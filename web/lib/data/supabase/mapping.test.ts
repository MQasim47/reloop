import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSeed } from "../seed";
import type { Db } from "../db";
import { collectVersions, diffRows } from "./diff";
import { emptyRows, fromRows, toRows } from "./mapping";
import { isUuid, withUuids } from "./seed-ids";
import { createTestDb, type TestDb } from "./test-db";

/** Top-level collections compared as sets (order is a presentation detail); nested arrays keep their order. */
function normalise(db: Db) {
  const sortBy = <T>(xs: T[], key: (x: T) => string) => [...xs].sort((a, b) => key(a).localeCompare(key(b)));
  return {
    users: sortBy(db.users, (u) => u.id),
    collectors: sortBy(db.collectors, (c) => c.userId),
    recyclers: sortBy(db.recyclers, (r) => r.id),
    // batchIds is a set (only ever used with includes); its stored order is by batch creation time.
    pickups: sortBy(db.pickups, (p) => p.id).map((p) => ({ ...p, batchIds: [...p.batchIds].sort() })),
    batches: sortBy(db.batches, (b) => b.id),
    rewards: sortBy(db.rewards, (r) => r.id),
    businesses: sortBy(db.businesses, (b) => b.id),
    coupons: sortBy(db.coupons, (c) => c.id),
    redemptions: sortBy(db.redemptions, (r) => r.id),
    notifications: sortBy(db.notifications, (n) => n.id),
    disputes: sortBy(db.disputes, (d) => d.id),
    rates: sortBy(db.rates, (r) => r.category),
    inquiries: sortBy(db.inquiries, (i) => i.id),
  };
}

const seed = withUuids(createSeed(new Date("2026-12-20T09:00:00.000Z"))).db;

describe("SupabaseRepository mapping (in memory)", () => {
  it("round-trips the whole demo seed: Db → rows → Db", () => {
    expect(normalise(fromRows(toRows(seed)))).toEqual(normalise(seed));
  });

  it("maps a pickup onto its table rows", () => {
    const p = seed.pickups.find((x) => x.items.length > 1 && x.events.length > 2)!;
    const rows = toRows(seed);
    const row = rows.pickups.find((r) => r.id === p.id)!;
    expect(row).toMatchObject({ code: p.code, household_id: p.householdId, address_area: p.address.area, slot_date: p.slot.date, status: p.status });
    expect(rows.pickup_items.filter((r) => r.pickup_id === p.id).map((r) => r.category)).toEqual(p.items.map((i) => i.category));
    expect(rows.pickup_events.filter((r) => r.pickup_id === p.id).map((r) => r.seq)).toEqual(p.events.map((_, i) => i));
  });

  it("leaves rows a user may not see out of the Db rather than failing", () => {
    const rows = toRows(seed);
    const onlyRates = fromRows({ category_rates: rows.category_rates });
    expect(onlyRates.rates).toHaveLength(5);
    expect(onlyRates.pickups).toEqual([]);
  });

  it("drops partner accounts, which have no app", () => {
    const rows = toRows(seed);
    rows.profiles.push({ ...rows.profiles[0], id: "partner-1", role: "partner" });
    expect(fromRows(rows).users.some((u) => u.id === "partner-1")).toBe(false);
  });

  it("gives every seeded entity a UUID, consistently", () => {
    expect(seed.users.every((u) => isUuid(u.id))).toBe(true);
    expect(seed.pickups.every((p) => isUuid(p.householdId) && p.batchIds.every(isUuid))).toBe(true);
    const again = withUuids(createSeed(new Date("2026-12-20T09:00:00.000Z"))).db;
    expect(again.users.map((u) => u.id)).toEqual(seed.users.map((u) => u.id));
  });
});

describe("diff", () => {
  it("updates only the columns that changed and checks the version", () => {
    const before = toRows(seed);
    const next = structuredClone(seed);
    const p = next.pickups.find((x) => x.status === "REQUESTED")!;
    p.declinedBy = [...p.declinedBy, seed.users[0].id];
    const versions = collectVersions({ pickups: before.pickups.map((r) => ({ ...r, version: 3 })) });
    const changes = diffRows(before, toRows(next), versions);
    expect(changes).toEqual([{ table: "pickups", op: "update", row: { id: p.id, declined_by: p.declinedBy }, expect_version: 3 }]);
  });

  it("inserts parents before children and deletes children before parents", () => {
    const all = diffRows(emptyRows(), toRows(seed));
    const order = [...new Set(all.map((c) => c.table))];
    expect(order.indexOf("profiles")).toBeLessThan(order.indexOf("pickups"));
    expect(order.indexOf("pickups")).toBeLessThan(order.indexOf("pickup_items"));
    const removed = diffRows(toRows(seed), emptyRows());
    const delOrder = [...new Set(removed.map((c) => c.table))];
    expect(delOrder.indexOf("pickup_items")).toBeLessThan(delOrder.indexOf("pickups"));
  });
});

describe("SupabaseRepository mapping (through Postgres)", () => {
  let db: TestDb;
  beforeAll(async () => {
    db = await createTestDb();
    await db.addAuthUsers(seed);
    await db.apply(diffRows(emptyRows(), toRows(seed)), { actor: null, action: "seed" });
  }, 60_000);
  afterAll(() => db?.close());

  it("stores the seed and reads back the same Db", async () => {
    const rows = await db.selectAll();
    expect(normalise(fromRows(rows))).toEqual(normalise(seed));
  });

  it("writes one audit row per commit", async () => {
    const audit = await db.select("audit_log");
    expect(audit.some((a) => a.action === "seed")).toBe(true);
  });
});
