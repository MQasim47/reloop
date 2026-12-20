import { groupBatchable } from "@/lib/domain/batch";
import { pickupTotals } from "@/lib/domain/pickup";
import { co2AvoidedKg, kgByCategory, lifetimePointsEarned, pointsBalance, pointsForItems } from "@/lib/domain/points";
import { isActive, isSettled } from "@/lib/domain/status";
import type { CategoryId, Pickup } from "@/lib/domain/types";
import { CATEGORY_IDS } from "@/lib/domain/types";
import type { Db } from "./db";

/** Pure read helpers over the database. Shared by screens; a real API would serve these as endpoints. */

const byNewest = (a: Pickup, b: Pickup) => Date.parse(b.createdAt) - Date.parse(a.createdAt);

export function householdPickups(db: Db, userId: string) {
  return db.pickups.filter((p) => p.householdId === userId).sort(byNewest);
}

export function householdSummary(db: Db, userId: string) {
  const mine = householdPickups(db, userId);
  const kg = kgByCategory(mine);
  const totalKg = Math.round(CATEGORY_IDS.reduce((s, c) => s + kg[c], 0) * 10) / 10;
  const settled = mine.filter((p) => isSettled(p.status));
  return {
    pickups: mine,
    active: mine.filter((p) => isActive(p.status)),
    needsConfirmation: mine.filter((p) => p.status === "COLLECTED"),
    pointsReady: mine.filter((p) => p.status === "DELIVERED").map((p) => ({ pickup: p, ...pointsState(db, p) })),
    kgByCategory: kg,
    totalKg,
    co2Kg: co2AvoidedKg(CATEGORY_IDS.map((c) => ({ category: c, kg: kg[c] }))),
    completed: settled.length,
    cashPkr: settled.reduce((s, p) => s + pickupTotals(p.items).cashPkr, 0),
    balance: pointsBalance(db.rewards, userId),
    lifetime: lifetimePointsEarned(db.rewards, userId),
  };
}

/** Points for a delivered pickup and whether they are held by a mismatch flag. */
export function pointsState(db: Db, pickup: Pickup) {
  const held = db.batches.some((b) => pickup.batchIds.includes(b.id) && b.status === "FLAGGED");
  return { points: pickup.pointsAwarded ?? pointsForItems(pickup.items, db.rates), held };
}

export function recyclersForPickup(db: Db, pickup: Pickup) {
  const ids = new Set(db.batches.filter((b) => pickup.batchIds.includes(b.id)).map((b) => b.recyclerId));
  return db.recyclers.filter((r) => ids.has(r.id));
}

export function userById(db: Db, id?: string) {
  return id ? db.users.find((u) => u.id === id) : undefined;
}

export function collectorProfile(db: Db, userId?: string) {
  return userId ? db.collectors.find((c) => c.userId === userId) : undefined;
}

export function recyclerByUser(db: Db, userId: string) {
  return db.recyclers.find((r) => r.userId === userId);
}

export function collectorState(db: Db, userId: string) {
  const mine = db.pickups.filter((p) => p.collectorId === userId).sort(byNewest);
  return {
    profile: collectorProfile(db, userId),
    active: mine.filter((p) => p.status === "ACCEPTED"),
    awaiting: mine.filter((p) => p.status === "COLLECTED" || p.status === "DISPUTED"),
    mine,
    ready: groupBatchable(db.pickups, db.batches, userId),
    batches: db.batches.filter((b) => b.collectorId === userId).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
  };
}

export function emptyKg(): Record<CategoryId, number> {
  return { plastic: 0, paper: 0, metal: 0, glass: 0, ewaste: 0 };
}
