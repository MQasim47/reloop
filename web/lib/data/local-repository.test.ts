import { beforeEach, describe, expect, it } from "vitest";
import { pointsBalance } from "@/lib/domain/points";
import { DEMO_USERS } from "./db";
import { createLocalRepository } from "./local-repository";
import { createSeed } from "./seed";
import { getDb, useDbStore } from "./store";

const repo = createLocalRepository();
const H = DEMO_USERS.household;
const C = DEMO_USERS.collector;
const R = DEMO_USERS.recycler;

beforeEach(() => {
  useDbStore.setState({ db: createSeed(new Date()), hydrated: true });
});

async function bookAndConfirm(kg: number) {
  const home = getDb().users.find((u) => u.id === H)!.addresses[0];
  const booked = await repo.pickups.book({
    householdId: H,
    address: home,
    slot: { date: "2026-12-22", window: "morning" },
    items: [{ category: "plastic", estimatedKg: 5 }],
  });
  await repo.pickups.accept(booked.id, C);
  await repo.pickups.recordWeights(booked.id, C, [{ category: "plastic", actualKg: kg, ratePkr: 70 }]);
  await repo.pickups.confirm(booked.id, H);
  return booked.id;
}

describe("LocalRepository: the full loop", () => {
  it("runs book → accept → weigh → confirm → batch → receive → reward", async () => {
    const before = pointsBalance(getDb().rewards, H);
    const id = await bookAndConfirm(5);
    expect(getDb().pickups.find((p) => p.id === id)!.status).toBe("CONFIRMED");
    expect(getDb().pickups.find((p) => p.id === id)!.cashPaidPkr).toBe(350);

    const batch = await repo.batches.create(C, "plastic", "r-mehran");
    expect(batch.items.some((i) => i.pickupId === id)).toBe(true);
    expect(getDb().pickups.find((p) => p.id === id)!.status).toBe("IN_BATCH");

    const found = await repo.batches.findIncomingByCode(batch.code.toLowerCase(), R);
    expect(found.id).toBe(batch.id);
    const result = await repo.batches.receive(batch.id, R, batch.totalKg);
    expect(result.flagged).toBe(false);
    expect(getDb().pickups.find((p) => p.id === id)!.status).toBe("DELIVERED");

    const points = await repo.pickups.collectPoints(id, H);
    expect(points).toBe(50 + 25);
    expect(pointsBalance(getDb().rewards, H)).toBe(before + 75);
    expect(getDb().pickups.find((p) => p.id === id)!.status).toBe("REWARDED");
    expect(getDb().notifications.some((n) => n.userId === H && n.kind === "points_ready")).toBe(true);
  }, 20_000);

  it("flags a mismatch above 5 % and holds points until an admin resolves it", async () => {
    const id = await bookAndConfirm(20);
    const batch = await repo.batches.create(C, "plastic", "r-mehran");
    const result = await repo.batches.receive(batch.id, R, Math.round(batch.totalKg * 0.9 * 10) / 10);
    expect(result.flagged).toBe(true);
    expect(getDb().batches.find((b) => b.id === batch.id)!.status).toBe("FLAGGED");
    await expect(repo.pickups.collectPoints(id, H)).rejects.toThrow("points_held");

    await repo.batches.resolveFlag(batch.id, DEMO_USERS.admin, "Re-weighed; moisture loss.");
    expect(await repo.pickups.collectPoints(id, H)).toBe(200 + 25);
  }, 20_000);

  it("rejects illegal actions", async () => {
    const home = getDb().users.find((u) => u.id === H)!.addresses[0];
    const p = await repo.pickups.book({ householdId: H, address: home, slot: { date: "2026-12-22", window: "evening" }, items: [{ category: "glass", estimatedKg: 2 }] });
    await expect(repo.pickups.confirm(p.id, H)).rejects.toThrow();
    await expect(repo.pickups.accept(p.id, "u-c-imdad")).rejects.toThrow("not_verified");
    await repo.pickups.accept(p.id, C);
    await expect(repo.pickups.accept(p.id, "u-c-shabbir")).rejects.toThrow("already_taken");
  });

  it("stops a collector from holding more than three accepted pickups", async () => {
    const home = getDb().users.find((u) => u.id === H)!.addresses[0];
    const book = () =>
      repo.pickups.book({ householdId: H, address: home, slot: { date: "2026-12-22", window: "morning" }, items: [{ category: "glass", estimatedKg: 2 }] });
    const already = getDb().pickups.filter((x) => x.collectorId === C && x.status === "ACCEPTED").length;
    for (let i = already; i < 3; i++) await repo.pickups.accept((await book()).id, C);
    await expect(repo.pickups.accept((await book()).id, C)).rejects.toThrow("active_limit");
    await expect(repo.batches.create(C, "glass", "r-indus")).rejects.toThrow("recycler_invalid");
  }, 20_000);

  it("resolves a dispute with corrected weights", async () => {
    const d = getDb().disputes.find((x) => x.status === "open")!;
    await repo.admin.resolveDispute(d.id, DEMO_USERS.admin, "adjusted", "Scale photo shows 7 kg", [{ category: "paper", actualKg: 7 }]);
    const p = getDb().pickups.find((x) => x.id === d.pickupId)!;
    expect(p.status).toBe("CONFIRMED");
    expect(p.items.find((i) => i.category === "paper")!.actualKg).toBe(7);
    expect(getDb().disputes.find((x) => x.id === d.id)!.status).toBe("resolved");
  });

  it("redeems a coupon only with enough points", async () => {
    const before = pointsBalance(getDb().rewards, H);
    const cheap = getDb().coupons.find((c) => c.active && c.costPoints <= before)!;
    const r = await repo.rewards.redeem(H, cheap.id);
    expect(r.code).toMatch(/^RL-/);
    expect(pointsBalance(getDb().rewards, H)).toBe(before - cheap.costPoints);
    await expect(repo.rewards.redeem(H, "cp-8")).rejects.toThrow("inactive");
  });
});
