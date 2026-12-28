import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pickup } from "@/lib/domain/types";
import { DEMO_USERS } from "../db";
import { createSeed } from "../seed";
import { diffRows } from "./diff";
import { emptyRows, toRows } from "./mapping";
import { uuidFor, withUuids } from "./seed-ids";
import { createTestDb, type TestDb } from "./test-db";

/**
 * Authorization rules, checked against real Postgres row-level security
 * (supabase/migrations/*_rls.sql) with the demo seed loaded.
 */

const seed = withUuids(createSeed(new Date("2026-12-20T09:00:00.000Z"))).db;
const id = (readable: string) => uuidFor(readable);
const AYESHA = id(DEMO_USERS.household);
const BILAL = id("u-h-bilal");
const GHULAM = id(DEMO_USERS.collector); // verified; serves Housing Society, not Station Road
const IMDAD = id("u-c-imdad"); // pending verification
const MEHRAN_USER = id(DEMO_USERS.recycler);
const ADMIN = id(DEMO_USERS.admin);

/** Two fresh open requests: one in Ghulam's area (Bilal's), one outside it. */
function request(pid: string, code: string, householdId: string, area: string): Pickup {
  const at = "2026-12-20T08:00:00.000Z";
  return {
    id: pid,
    code,
    householdId,
    address: { id: id(`addr-${pid}`), label: "Home", line: "House 1", area },
    slot: { date: "2026-12-21", window: "morning" },
    items: [{ category: "plastic", estimatedKg: 4 }],
    status: "REQUESTED",
    events: [{ status: "REQUESTED", at, by: householdId }],
    createdAt: at,
    declinedBy: [],
    batchIds: [],
    deliveredCategories: [],
  };
}
const IN_AREA = id("p-test-in-area");
const OUT_OF_AREA = id("p-test-out-of-area");
seed.pickups.push(request(IN_AREA, "RL-9001", BILAL, "Housing Society"), request(OUT_OF_AREA, "RL-9002", BILAL, "Station Road"));

let db: TestDb;
const as = (userId: string) => ({ role: "authenticated" as const, userId });
const ids = (rows: Record<string, unknown>[]) => rows.map((r) => String(r.id));

beforeAll(async () => {
  db = await createTestDb();
  await db.addAuthUsers(seed);
  await db.apply(diffRows(emptyRows(), toRows(seed)), null);
}, 60_000);
afterAll(() => db?.close());

describe("households", () => {
  it("see only their own pickups: a household cannot read another household's pickup", async () => {
    const mine = await db.select("pickups", as(AYESHA));
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((p) => p.household_id === AYESHA)).toBe(true);
    expect(ids(mine)).not.toContain(IN_AREA);
    const bilals = seed.pickups.filter((p) => p.householdId === BILAL).map((p) => p.id);
    expect(ids(mine).some((x) => bilals.includes(x))).toBe(false);
  });

  it("cannot read another household's items, history, points, addresses or notifications", async () => {
    const items = await db.select("pickup_items", as(AYESHA));
    expect(items.some((i) => i.pickup_id === IN_AREA)).toBe(false);
    const events = await db.select("pickup_events", as(AYESHA));
    expect(events.some((e) => e.pickup_id === IN_AREA)).toBe(false);
    for (const table of ["reward_transactions", "addresses", "notifications", "coupon_redemptions"] as const) {
      const rows = await db.select(table, as(AYESHA));
      expect(rows.every((r) => r.user_id === AYESHA), table).toBe(true);
    }
  });

  it("see their own profile and the collectors who handled their pickups, not other households", async () => {
    const profiles = await db.select("profiles", as(AYESHA));
    expect(ids(profiles)).toContain(AYESHA);
    expect(ids(profiles)).not.toContain(BILAL);
    const theirCollectors = new Set(seed.pickups.filter((p) => p.householdId === AYESHA && p.collectorId).map((p) => p.collectorId));
    for (const c of theirCollectors) expect(ids(profiles)).toContain(c);
  });

  it("cannot read the audit log or partner inquiries", async () => {
    expect(await db.select("audit_log", as(AYESHA))).toEqual([]);
    expect(await db.select("partner_inquiries", as(AYESHA))).toEqual([]);
  });
});

describe("collectors", () => {
  it("see open requests in their areas and the pickups they accepted, nothing else", async () => {
    const seen = await db.select("pickups", as(GHULAM));
    expect(ids(seen)).toContain(IN_AREA);
    expect(ids(seen)).not.toContain(OUT_OF_AREA);
    for (const p of seen) {
      const own = p.collector_id === GHULAM;
      const open = p.status === "REQUESTED";
      expect(own || open).toBe(true);
    }
  });

  it("see the household behind a request they can see", async () => {
    expect(ids(await db.select("profiles", as(GHULAM)))).toContain(BILAL);
  });

  it("see no open requests while pending verification", async () => {
    const seen = await db.select("pickups", as(IMDAD));
    expect(seen.filter((p) => p.status === "REQUESTED")).toEqual([]);
  });
});

describe("recyclers", () => {
  it("see only batches sent to them", async () => {
    const mehran = seed.recyclers.find((r) => r.userId === MEHRAN_USER)!;
    const batches = await db.select("batches", as(MEHRAN_USER));
    expect(batches.length).toBeGreaterThan(0);
    expect(batches.every((b) => b.recycler_id === mehran.id)).toBe(true);
    const others = seed.batches.filter((b) => b.recyclerId !== mehran.id).map((b) => b.id);
    expect(others.length).toBeGreaterThan(0);
    expect(ids(batches).some((x) => others.includes(x))).toBe(false);
  });

  it("see the pickups in their batches but no open requests", async () => {
    const pickups = await db.select("pickups", as(MEHRAN_USER));
    expect(ids(pickups)).not.toContain(IN_AREA);
    expect(pickups.every((p) => p.status !== "REQUESTED")).toBe(true);
  });
});

describe("admins", () => {
  it("see everything, including the audit log", async () => {
    expect((await db.select("pickups", as(ADMIN))).length).toBe(seed.pickups.length);
    expect((await db.select("profiles", as(ADMIN))).length).toBe(seed.users.length);
    expect((await db.select("partner_inquiries", as(ADMIN))).length).toBe(seed.inquiries.length);
  });
});

describe("anonymous visitors", () => {
  it("see materials, rates and coupons, but no people or pickups", async () => {
    const anon = { role: "anon" as const };
    expect((await db.select("category_rates", anon)).length).toBe(5);
    expect((await db.select("coupons", anon)).length).toBe(seed.coupons.length);
    await expect(db.select("pickups", anon)).rejects.toThrow(/permission denied/);
    await expect(db.select("profiles", anon)).rejects.toThrow(/permission denied/);
  });
});

describe("writes", () => {
  it("are impossible from the browser: no direct insert, update or delete", async () => {
    await expect(db.as("authenticated", AYESHA, () => db.pg.query("update public.pickups set status = 'REWARDED' where household_id = $1", [AYESHA]))).rejects.toThrow(
      /permission denied/,
    );
    await expect(
      db.as("authenticated", AYESHA, () => db.pg.query("insert into public.reward_transactions (user_id, type, points) values ($1, 'adjust', 100000)", [AYESHA])),
    ).rejects.toThrow(/permission denied/);
    await expect(db.as("authenticated", ADMIN, () => db.pg.query("delete from public.audit_log"))).rejects.toThrow(/permission denied/);
  });

  it("cannot go through the commit function either", async () => {
    await expect(db.as("authenticated", ADMIN, () => db.pg.query("select public.reloop_apply('[]'::jsonb, null)"))).rejects.toThrow(/permission denied/);
  });
});
