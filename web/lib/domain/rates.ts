import type { CategoryId, CategoryRate } from "./types";

/** Nawabshah pilot defaults (PKR per kg, late 2026 street prices for sorted material). */
export const DEFAULT_RATES: Record<CategoryId, Omit<CategoryRate, "category" | "updatedAt">> = {
  plastic: { householdRatePkr: 70, partnerRatePkr: 95, pointsPerKg: 10 },
  paper: { householdRatePkr: 40, partnerRatePkr: 55, pointsPerKg: 6 },
  metal: { householdRatePkr: 130, partnerRatePkr: 165, pointsPerKg: 8 },
  glass: { householdRatePkr: 14, partnerRatePkr: 22, pointsPerKg: 5 },
  ewaste: { householdRatePkr: 190, partnerRatePkr: 260, pointsPerKg: 15 },
};

/** Bonus points for every pickup whose loop closes. */
export const LOOP_BONUS_POINTS = 25;

/** One-time points for a new household. */
export const WELCOME_BONUS_POINTS = 50;

/**
 * Approximate kg CO₂e avoided per kg recycled instead of dumped or burned.
 * Conservative values from published ranges for mixed post-consumer streams;
 * always presented to users as an estimate.
 */
export const CO2_FACTORS: Record<CategoryId, number> = {
  plastic: 1.5,
  paper: 0.9,
  metal: 1.8,
  glass: 0.3,
  ewaste: 2.5,
};

/** Weight-entry limits per category on a single pickup. */
export const WEIGHT_LIMITS = { minKg: 0.1, maxKg: 500, step: 0.1 } as const;

/** Batch weight difference above which a batch is flagged. */
export const MISMATCH_THRESHOLD = 0.05;

export function rateFor(rates: readonly CategoryRate[], category: CategoryId): CategoryRate {
  const found = rates.find((r) => r.category === category);
  if (found) return found;
  return { category, ...DEFAULT_RATES[category], updatedAt: new Date(0).toISOString() };
}

export function validateRate(rate: Pick<CategoryRate, "householdRatePkr" | "partnerRatePkr" | "pointsPerKg">): string | null {
  if (!(rate.householdRatePkr > 0)) return "household_rate_positive";
  if (!(rate.partnerRatePkr > 0)) return "partner_rate_positive";
  if (rate.partnerRatePkr < rate.householdRatePkr) return "partner_below_household";
  if (!Number.isInteger(rate.pointsPerKg) || rate.pointsPerKg < 0) return "points_whole";
  return null;
}
