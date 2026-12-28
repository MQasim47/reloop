import { WEIGHT_LIMITS } from "./rates";
import type { CategoryId, PickupItem } from "./types";

/** Rounds to one decimal: scales show 0.1 kg. */
export function roundKg(kg: number): number {
  return Math.round(kg * 10) / 10;
}

/** Cash is counted in whole rupees. */
export function roundPkr(pkr: number): number {
  return Math.round(pkr);
}

export function itemAmountPkr(item: PickupItem): number {
  if (item.actualKg === undefined || item.ratePkr === undefined) return 0;
  return roundPkr(item.actualKg * item.ratePkr);
}

export interface PickupTotals {
  estimatedKg: number;
  actualKg: number;
  /** Cash owed to the household, sum of rounded line amounts. */
  cashPkr: number;
  /** True once every item has an actual weight and a rate. */
  weighed: boolean;
}

export function pickupTotals(items: readonly PickupItem[]): PickupTotals {
  let estimatedKg = 0;
  let actualKg = 0;
  let cashPkr = 0;
  let weighed = items.length > 0;
  for (const item of items) {
    estimatedKg += item.estimatedKg;
    if (item.actualKg === undefined || item.ratePkr === undefined) weighed = false;
    actualKg += item.actualKg ?? 0;
    cashPkr += itemAmountPkr(item);
  }
  return { estimatedKg: roundKg(estimatedKg), actualKg: roundKg(actualKg), cashPkr, weighed };
}

export type WeightError = "missing" | "too_low" | "too_high" | "not_a_number";

export function validateWeight(kg: number | undefined): WeightError | null {
  if (kg === undefined) return "missing";
  if (!Number.isFinite(kg)) return "not_a_number";
  if (kg < WEIGHT_LIMITS.minKg) return "too_low";
  if (kg > WEIGHT_LIMITS.maxKg) return "too_high";
  return null;
}

/**
 * Validates a booking request: at least one category, no duplicates,
 * every estimate within limits.
 */
export function validateBookingItems(items: readonly Pick<PickupItem, "category" | "estimatedKg">[]): string | null {
  if (items.length === 0) return "no_items";
  const seen = new Set<CategoryId>();
  for (const item of items) {
    if (seen.has(item.category)) return "duplicate_category";
    seen.add(item.category);
    const err = validateWeight(item.estimatedKg);
    if (err) return `estimate_${err}`;
  }
  return null;
}

/**
 * Applies the collector's weighing to the requested items. Categories the
 * collector added on site are appended; requested categories that were not
 * found are kept at 0 kg so the household sees the difference.
 */
export function applyWeighing(
  requested: readonly PickupItem[],
  weighed: readonly { category: CategoryId; actualKg: number; ratePkr: number }[],
): PickupItem[] {
  const result: PickupItem[] = requested.map((item) => {
    const w = weighed.find((x) => x.category === item.category);
    return { ...item, actualKg: w ? roundKg(w.actualKg) : 0, ratePkr: w ? w.ratePkr : item.ratePkr ?? 0 };
  });
  for (const w of weighed) {
    if (!requested.some((r) => r.category === w.category)) {
      result.push({ category: w.category, estimatedKg: 0, actualKg: roundKg(w.actualKg), ratePkr: w.ratePkr });
    }
  }
  return result;
}

/** Items that actually carry material (used for batching, points and impact). */
export function weighedItems(items: readonly PickupItem[]): PickupItem[] {
  return items.filter((i) => (i.actualKg ?? 0) > 0);
}

/** Relative difference between estimate and actual, for "estimate accuracy" hints. */
export function estimateDelta(totals: PickupTotals): number {
  if (totals.estimatedKg === 0) return 0;
  return (totals.actualKg - totals.estimatedKg) / totals.estimatedKg;
}

/** A collector may hold this many accepted (not yet weighed) pickups at once. */
export const MAX_ACTIVE_PICKUPS = 3;

/** True when a collector holding `activeCount` accepted pickups may accept another. */
export function canAcceptMore(activeCount: number): boolean {
  return activeCount < MAX_ACTIVE_PICKUPS;
}

/**
 * True when a collector may see and accept a request: verified, and the pickup's
 * area is one of the areas they serve. Mirrored by the database's row-level security.
 */
export function servesRequest(
  collector: { verification: string; areas: readonly string[] } | undefined,
  pickup: { status: string; address: { area: string }; declinedBy: readonly string[] },
  collectorId: string,
): boolean {
  return (
    !!collector &&
    collector.verification === "verified" &&
    pickup.status === "REQUESTED" &&
    collector.areas.includes(pickup.address.area) &&
    !pickup.declinedBy.includes(collectorId)
  );
}
