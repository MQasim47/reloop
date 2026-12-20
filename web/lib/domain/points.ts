import { weighedItems } from "./pickup";
import { CO2_FACTORS, LOOP_BONUS_POINTS, rateFor } from "./rates";
import type { CategoryId, CategoryRate, Coupon, Pickup, PickupItem, RewardTransaction } from "./types";

/**
 * Points for one closed loop: household-confirmed kg × points-per-kg for the
 * material, rounded down per pickup, plus the loop bonus.
 */
export function pointsForItems(items: readonly PickupItem[], rates: readonly CategoryRate[]): number {
  const weighed = weighedItems(items);
  if (weighed.length === 0) return 0;
  const raw = weighed.reduce((sum, i) => sum + (i.actualKg ?? 0) * rateFor(rates, i.category).pointsPerKg, 0);
  return Math.floor(raw + 1e-9) + LOOP_BONUS_POINTS;
}

export function pointsBreakdown(items: readonly PickupItem[], rates: readonly CategoryRate[]) {
  const lines = weighedItems(items).map((i) => {
    const perKg = rateFor(rates, i.category).pointsPerKg;
    return { category: i.category, kg: i.actualKg ?? 0, perKg, points: (i.actualKg ?? 0) * perKg };
  });
  return { lines, bonus: lines.length ? LOOP_BONUS_POINTS : 0, total: pointsForItems(items, rates) };
}

export function pointsBalance(transactions: readonly RewardTransaction[], userId: string): number {
  return transactions.filter((t) => t.userId === userId).reduce((sum, t) => sum + t.points, 0);
}

export function lifetimePointsEarned(transactions: readonly RewardTransaction[], userId: string): number {
  return transactions.filter((t) => t.userId === userId && t.points > 0).reduce((sum, t) => sum + t.points, 0);
}

export type RedeemError = "inactive" | "out_of_stock" | "insufficient_points";

export function canRedeem(balance: number, coupon: Coupon): RedeemError | null {
  if (!coupon.active) return "inactive";
  if (coupon.stock <= 0) return "out_of_stock";
  if (balance < coupon.costPoints) return "insufficient_points";
  return null;
}

/** Eight-character voucher code shown to the shopkeeper, e.g. RL-7KD2-Q9. */
export function makeVoucherCode(random: () => number = Math.random): string {
  const a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const pick = () => a[Math.floor(random() * a.length)];
  return `RL-${pick()}${pick()}${pick()}${pick()}-${pick()}${pick()}`;
}

/** Estimated kg CO₂e avoided. */
export function co2AvoidedKg(items: readonly { category: CategoryId; kg: number }[]): number {
  const total = items.reduce((sum, i) => sum + i.kg * CO2_FACTORS[i.category], 0);
  return Math.round(total * 10) / 10;
}

/** Recycled kg by category from settled pickups (household confirmed the weight). */
export function kgByCategory(pickups: readonly Pickup[]): Record<CategoryId, number> {
  const out: Record<CategoryId, number> = { plastic: 0, paper: 0, metal: 0, glass: 0, ewaste: 0 };
  for (const p of pickups) {
    if (!["CONFIRMED", "IN_BATCH", "DELIVERED", "REWARDED"].includes(p.status)) continue;
    for (const i of weighedItems(p.items)) out[i.category] = Math.round((out[i.category] + (i.actualKg ?? 0)) * 10) / 10;
  }
  return out;
}
