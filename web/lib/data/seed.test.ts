import { describe, expect, it } from "vitest";
import { batchTotal, isFullyBatched } from "@/lib/domain/batch";
import { pointsBalance } from "@/lib/domain/points";
import { canTransition } from "@/lib/domain/status";
import { DEMO_USERS } from "./db";
import { createSeed } from "./seed";

const now = new Date(2026, 11, 21, 11, 30);
const db = createSeed(now);

describe("seed data", () => {
  it("is deterministic for the same moment", () => {
    expect(JSON.stringify(createSeed(now))).toBe(JSON.stringify(db));
  });

  it("has about 60 pickups spread over the last 8 weeks", () => {
    expect(db.pickups.length).toBeGreaterThanOrEqual(55);
    expect(db.pickups.length).toBeLessThanOrEqual(75);
    const oldest = Math.min(...db.pickups.map((p) => Date.parse(p.createdAt)));
    expect(now.getTime() - oldest).toBeLessThanOrEqual(58 * 86_400_000);
    expect(db.pickups.every((p) => Date.parse(p.createdAt) < now.getTime())).toBe(true);
  });

  it("gives every pickup, batch and user a unique code or id", () => {
    const unique = (xs: string[]) => new Set(xs).size === xs.length;
    expect(unique(db.pickups.map((p) => p.code))).toBe(true);
    expect(unique(db.pickups.map((p) => p.id))).toBe(true);
    expect(unique(db.batches.map((b) => b.code))).toBe(true);
    expect(unique(db.users.map((u) => u.id))).toBe(true);
  });

  it("has one demo account per role", () => {
    for (const id of Object.values(DEMO_USERS)) expect(db.users.some((u) => u.id === id)).toBe(true);
  });

  it("only uses legal status transitions, in time order", () => {
    for (const p of db.pickups) {
      expect(p.events[0].status).toBe("REQUESTED");
      for (let i = 1; i < p.events.length; i++) {
        const prev = p.events[i - 1];
        const next = p.events[i];
        expect(canTransition(prev.status, next.status), `${p.id}: ${prev.status} → ${next.status}`).toBe(true);
        expect(Date.parse(next.at)).toBeGreaterThanOrEqual(Date.parse(prev.at));
      }
      expect(p.events.at(-1)!.status).toBe(p.status);
    }
  });

  it("keeps batches consistent with the pickups inside", () => {
    for (const b of db.batches) {
      expect(b.totalKg).toBe(batchTotal(b.items));
      for (const item of b.items) {
        const p = db.pickups.find((x) => x.id === item.pickupId)!;
        expect(p.batchIds).toContain(b.id);
        expect(p.items.find((i) => i.category === b.category)?.actualKg).toBe(item.kg);
      }
      if (b.status === "FLAGGED") expect(Math.abs(b.variance!)).toBeGreaterThan(0.05);
      if (b.status === "RECEIVED") expect(Math.abs(b.variance!)).toBeLessThanOrEqual(0.05);
    }
    for (const p of db.pickups.filter((x) => ["IN_BATCH", "DELIVERED", "REWARDED"].includes(x.status))) {
      expect(isFullyBatched(p, db.batches), p.id).toBe(true);
    }
  });

  it("awards points exactly once per rewarded pickup", () => {
    for (const p of db.pickups.filter((x) => x.status === "REWARDED")) {
      const tx = db.rewards.filter((t) => t.pickupId === p.id);
      expect(tx).toHaveLength(1);
      expect(tx[0].points).toBe(p.pointsAwarded);
    }
    expect(pointsBalance(db.rewards, DEMO_USERS.household)).toBeGreaterThan(300);
  });

  it("sets up the live demo", () => {
    expect(db.pickups.filter((p) => p.status === "REQUESTED").length).toBeGreaterThanOrEqual(3);
    expect(db.batches.some((b) => b.status === "IN_TRANSIT" && b.recyclerId === "r-mehran")).toBe(true);
    expect(db.batches.some((b) => b.status === "FLAGGED")).toBe(true);
    expect(db.disputes.some((d) => d.status === "open")).toBe(true);
    expect(db.collectors.some((c) => c.verification === "pending")).toBe(true);
    expect(db.pickups.some((p) => p.householdId === DEMO_USERS.household && ["REQUESTED", "ACCEPTED", "COLLECTED"].includes(p.status))).toBe(false);
  });
});
