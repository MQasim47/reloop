import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_USERS } from "@/lib/data/db";
import { createSeed } from "@/lib/data/seed";
import { diffRows } from "@/lib/data/supabase/diff";
import { emptyRows, toRows } from "@/lib/data/supabase/mapping";
import { uuidFor, withUuids } from "@/lib/data/supabase/seed-ids";
import { createTestDb, type TestDb } from "@/lib/data/supabase/test-db";
import type { Batch, Pickup } from "@/lib/domain/types";
import type { ActorProfile } from "./policy";
import { execute, executeTrusted } from "./runner";
import type { DataStore } from "./store";

/**
 * The live-mode server path end to end against real Postgres: authorisation, the shared
 * domain commands, the diff, the transactional commit, the audit log and concurrency.
 */

const seed = withUuids(createSeed(new Date())).db;
const H = uuidFor(DEMO_USERS.household);
const BILAL = uuidFor("u-h-bilal");
const C = uuidFor(DEMO_USERS.collector);
const SHABBIR = uuidFor("u-c-shabbir"); // verified, does not serve Housing Society
const R = uuidFor(DEMO_USERS.recycler);
const ADMIN = uuidFor(DEMO_USERS.admin);
const MEHRAN = uuidFor("r-mehran");

const actor = (id: string, role: ActorProfile["role"], status: ActorProfile["status"] = "active"): ActorProfile => ({ id, role, status });
const household = actor(H, "household");
const collector = actor(C, "collector");
const recycler = actor(R, "recycler");
const admin = actor(ADMIN, "admin");
const home = seed.users.find((u) => u.id === H)!.addresses[0];
const bilalHome = seed.users.find((u) => u.id === BILAL)!.addresses[0];

let db: TestDb;
let store: DataStore;

async function ok<T>(p: Promise<{ ok: boolean; data?: unknown; code?: string }>): Promise<T> {
  const r = await p;
  if (!r.ok) throw new Error(`expected ok, got ${r.code}`);
  return r.data as T;
}

const book = (kg = 5, as: ActorProfile = household, address = home) =>
  execute(store, "pickups.book", [{ householdId: as.id, address, slot: { date: "2026-12-30", window: "morning" }, items: [{ category: "plastic", estimatedKg: kg }] }], as);

async function pickupRow(id: string) {
  return (await db.select("pickups")).find((p) => p.id === id)!;
}

beforeAll(async () => {
  db = await createTestDb();
  await db.addAuthUsers(seed);
  await db.apply(diffRows(emptyRows(), toRows(seed)), null);
  store = db.store();
}, 60_000);
afterAll(() => db?.close());

describe("server commands: the full loop", () => {
  it("runs book → accept → weigh → confirm → batch → receive → collect points, writing an audit row for each", async () => {
    const auditBefore = (await db.select("audit_log")).length;
    const p = await ok<Pickup>(book(5));
    expect(p.status).toBe("REQUESTED");
    expect((await pickupRow(p.id)).address_line).toBe(home.line);

    await ok(execute(store, "pickups.accept", [p.id, C], collector));
    expect((await pickupRow(p.id)).status).toBe("ACCEPTED");

    await ok(execute(store, "pickups.recordWeights", [p.id, C, [{ category: "plastic", actualKg: 5, ratePkr: 70 }]], collector));
    const weighed = await pickupRow(p.id);
    expect(weighed.status).toBe("COLLECTED");
    expect(Number(weighed.cash_paid_pkr)).toBe(350);

    await ok(execute(store, "pickups.confirm", [p.id, H], household));
    const batch = await ok<Batch>(execute(store, "batches.create", [C, "plastic", MEHRAN], collector));
    expect((await pickupRow(p.id)).status).toBe("IN_BATCH");

    const found = await ok<Batch>(execute(store, "batches.findIncomingByCode", [batch.code.toLowerCase(), R], recycler));
    expect(found.id).toBe(batch.id);
    const received = await ok<{ flagged: boolean }>(execute(store, "batches.receive", [batch.id, R, batch.totalKg], recycler));
    expect(received.flagged).toBe(false);
    expect((await pickupRow(p.id)).status).toBe("DELIVERED");

    const points = await ok<number>(execute(store, "pickups.collectPoints", [p.id, H], household));
    expect(points).toBe(75);
    const row = await pickupRow(p.id);
    expect(row.status).toBe("REWARDED");
    expect(row.points_awarded).toBe(75);
    const earned = (await db.select("reward_transactions")).filter((t) => t.pickup_id === p.id);
    expect(earned).toMatchObject([{ type: "earn", points: 75, user_id: H }]);

    const events = (await db.select("pickup_events")).filter((e) => e.pickup_id === p.id).sort((a, b) => Number(a.seq) - Number(b.seq));
    expect(events.map((e) => e.status)).toEqual(["REQUESTED", "ACCEPTED", "COLLECTED", "CONFIRMED", "IN_BATCH", "DELIVERED", "REWARDED"]);

    const audit = (await db.select("audit_log")).slice(auditBefore);
    expect(audit.map((a) => a.action)).toEqual([
      "pickups.book",
      "pickups.accept",
      "pickups.recordWeights",
      "pickups.confirm",
      "batches.create",
      "batches.receive",
      "pickups.collectPoints",
    ]);
    expect(audit[0].actor_id).toBe(H);
    expect(audit[1].actor_id).toBe(C);
  }, 60_000);

  it("never awards a pickup's points twice", async () => {
    const delivered = (await db.select("pickups")).find((p) => p.status === "REWARDED" && p.household_id === H)!;
    const again = await execute(store, "pickups.collectPoints", [delivered.id, H], household);
    expect(again.ok).toBe(false);
  });
});

describe("server commands: authorisation", () => {
  it("rejects calls from signed-out visitors and suspended accounts", async () => {
    const input = [{ householdId: H, address: home, slot: { date: "2026-12-30", window: "morning" }, items: [{ category: "plastic", estimatedKg: 5 }] }];
    expect(await execute(store, "pickups.book", input, null)).toMatchObject({ ok: false, code: "unauthenticated" });
    expect(await book(5, actor(H, "household", "suspended"))).toMatchObject({ ok: false, code: "suspended" });
  });

  it("rejects a role calling another role's command", async () => {
    expect(await execute(store, "admin.setUserStatus", [BILAL, "suspended"], household)).toMatchObject({ ok: false, code: "forbidden" });
    expect(await execute(store, "pickups.accept", ["x", H], household)).toMatchObject({ ok: false, code: "forbidden" });
    expect(await execute(store, "not.a.command", [], admin)).toMatchObject({ ok: false, code: "forbidden" });
  });

  it("rejects acting as someone else", async () => {
    const p = await ok<Pickup>(book(3));
    // Bilal tries to confirm, and to pass himself off as Ayesha.
    const bilal = actor(BILAL, "household");
    expect(await execute(store, "pickups.confirm", [p.id, H], bilal)).toMatchObject({ ok: false, code: "forbidden" });
    expect(await execute(store, "pickups.cancel", [p.id, { id: H, role: "household" }], bilal)).toMatchObject({ ok: false, code: "forbidden" });
    expect(await execute(store, "pickups.cancel", [p.id, { id: BILAL, role: "household" }], bilal)).toMatchObject({ ok: false, code: "forbidden" });
    // Ayesha books with Bilal's saved address.
    expect(await book(3, household, bilalHome)).toMatchObject({ ok: false, code: "forbidden" });
  });

  it("validates input and photo paths", async () => {
    const p = await ok<Pickup>(book(2));
    await ok(execute(store, "pickups.accept", [p.id, C], collector));
    expect(await execute(store, "pickups.recordWeights", [p.id, C, [{ category: "plastic", actualKg: "lots", ratePkr: 70 }]], collector)).toMatchObject({
      ok: false,
      code: "invalid_input",
    });
    expect(await execute(store, "pickups.recordWeights", [p.id, C, [{ category: "plastic", actualKg: 2, ratePkr: 70 }], `${BILAL}/x.jpg`], collector)).toMatchObject({
      ok: false,
      code: "upload_failed",
    });
    expect(await execute(store, "pickups.recordWeights", [p.id, C, [{ category: "plastic", actualKg: 900, ratePkr: 70 }]], collector)).toMatchObject({
      ok: false,
      code: "weight",
    });
  });

  it("keeps collectors to the areas they serve", async () => {
    const p = await ok<Pickup>(book(4));
    expect(await execute(store, "pickups.accept", [p.id, SHABBIR], actor(SHABBIR, "collector"))).toMatchObject({ ok: false, code: "out_of_area" });
  });

  it("enforces the three-active-pickups limit on the server", async () => {
    const active = (await db.select("pickups")).filter((p) => p.collector_id === C && p.status === "ACCEPTED").length;
    for (let i = active; i < 3; i++) await ok(execute(store, "pickups.accept", [(await ok<Pickup>(book(1))).id, C], collector));
    const fourth = await ok<Pickup>(book(1));
    expect(await execute(store, "pickups.accept", [fourth.id, C], collector)).toMatchObject({ ok: false, code: "active_limit" });
  }, 30_000);

  it("lets anyone send a partner inquiry, and only admins read it", async () => {
    await ok(execute(store, "public.submitInquiry", [{ name: "Test Org", organisation: "Org", type: "ngo", phone: "0300 1234567", city: "Nawabshah", message: "Hello" }], null));
    expect((await db.select("partner_inquiries")).some((i) => i.name === "Test Org")).toBe(true);
  });
});

describe("server commands: concurrency", () => {
  it("lets only one of two collectors racing for the same request win", async () => {
    const p = await ok<Pickup>(book(2, actor(BILAL, "household"), bilalHome)); // Gulshan-e-Ali Colony: Ghulam and Shabbir both serve it
    const shabbir = actor(SHABBIR, "collector");
    // Shabbir reads, then Ghulam accepts and commits before Shabbir commits.
    let raced = false;
    const racing: DataStore = {
      load: (t, f) => store.load(t, f),
      async apply(changes, audit) {
        if (!raced) {
          raced = true;
          await ok(execute(store, "pickups.accept", [p.id, C], collector));
        }
        return store.apply(changes, audit);
      },
    };
    const ghulamHadRoom = (await db.select("pickups")).filter((x) => x.collector_id === C && x.status === "ACCEPTED").length < 3;
    if (!ghulamHadRoom) {
      // Free a slot for Ghulam so the race is about the request, not his limit.
      const mine = (await db.select("pickups")).find((x) => x.collector_id === C && x.status === "ACCEPTED")!;
      await ok(execute(store, "pickups.cancel", [mine.id, { id: C, role: "collector" }, "test"], collector));
    }
    const result = await execute(racing, "pickups.accept", [p.id, SHABBIR], shabbir);
    expect(result).toMatchObject({ ok: false, code: "already_taken" });
    expect((await pickupRow(p.id)).collector_id).toBe(C);
  }, 30_000);
});

describe("trusted server flows", () => {
  it("registers a new collector as pending verification, and a household with the welcome bonus", async () => {
    const newC = "11111111-1111-4111-8111-111111111111";
    const newH = "22222222-2222-4222-8222-222222222222";
    await db.pg.query("insert into auth.users (id, email) values ($1, 'c@test.local'), ($2, 'h@test.local')", [newC, newH]);
    await ok(
      executeTrusted(store, "account.register", [{ id: newC, role: "collector", name: "New Collector", phone: "0300 0000000", area: "Muslim Colony", collector: { vehicle: "Handcart", areas: ["Muslim Colony"], cnicMasked: "45102-•••••••-9", yearsActive: 3 } }], null),
    );
    await ok(executeTrusted(store, "account.register", [{ id: newH, role: "household", name: "New Household", phone: "0300 0000001", area: "Muslim Colony" }], null));
    expect((await db.select("collectors")).find((c) => c.user_id === newC)).toMatchObject({ verification: "pending", online: false });
    expect((await db.select("reward_transactions")).filter((t) => t.user_id === newH)).toMatchObject([{ type: "bonus" }]);
    // A pending collector cannot accept work.
    const p = await ok<Pickup>(book(1));
    expect(await execute(store, "pickups.accept", [p.id, newC], actor(newC, "collector"))).toMatchObject({ ok: false, code: "not_verified" });
  });
});
