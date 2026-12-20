import { describe, expect, it } from "vitest";
import {
  canRedeem,
  co2AvoidedKg,
  kgByCategory,
  lifetimePointsEarned,
  makeVoucherCode,
  pointsBalance,
  pointsBreakdown,
  pointsForItems,
} from "./points";
import { DEFAULT_RATES, LOOP_BONUS_POINTS } from "./rates";
import { makePickup } from "./test-helpers";
import type { CategoryRate, Coupon, RewardTransaction } from "./types";

const rates: CategoryRate[] = (Object.keys(DEFAULT_RATES) as (keyof typeof DEFAULT_RATES)[]).map((c) => ({
  category: c,
  ...DEFAULT_RATES[c],
  updatedAt: "2026-12-01T00:00:00.000Z",
}));

describe("points", () => {
  it("gives 10 points per kg of plastic plus the loop bonus", () => {
    expect(pointsForItems([{ category: "plastic", estimatedKg: 5, actualKg: 5, ratePkr: 70 }], rates)).toBe(50 + LOOP_BONUS_POINTS);
  });

  it("uses the per-material rate and rounds down once per pickup", () => {
    const items = [
      { category: "plastic" as const, estimatedKg: 4, actualKg: 4.25, ratePkr: 70 }, // 42.5
      { category: "paper" as const, estimatedKg: 6, actualKg: 6.1, ratePkr: 40 }, // 36.6
      { category: "ewaste" as const, estimatedKg: 1, actualKg: 1.3, ratePkr: 190 }, // 19.5
    ];
    expect(pointsForItems(items, rates)).toBe(98 + LOOP_BONUS_POINTS);
  });

  it("ignores items with no actual weight and gives nothing for an empty pickup", () => {
    expect(pointsForItems([{ category: "glass", estimatedKg: 3 }], rates)).toBe(0);
    expect(pointsForItems([{ category: "glass", estimatedKg: 3, actualKg: 0, ratePkr: 14 }], rates)).toBe(0);
  });

  it("honours admin-edited rates", () => {
    const edited = rates.map((r) => (r.category === "plastic" ? { ...r, pointsPerKg: 12 } : r));
    expect(pointsForItems([{ category: "plastic", estimatedKg: 2, actualKg: 2, ratePkr: 70 }], edited)).toBe(24 + LOOP_BONUS_POINTS);
  });

  it("explains the total line by line", () => {
    const b = pointsBreakdown([{ category: "metal", estimatedKg: 3, actualKg: 3, ratePkr: 130 }], rates);
    expect(b.lines).toEqual([{ category: "metal", kg: 3, perKg: 8, points: 24 }]);
    expect(b.bonus).toBe(LOOP_BONUS_POINTS);
    expect(b.total).toBe(24 + LOOP_BONUS_POINTS);
  });
});

describe("balance and redemption", () => {
  const tx: RewardTransaction[] = [
    { id: "1", userId: "u1", type: "bonus", points: 50, at: "2026-11-01T00:00:00.000Z" },
    { id: "2", userId: "u1", type: "earn", points: 120, at: "2026-11-10T00:00:00.000Z" },
    { id: "3", userId: "u1", type: "redeem", points: -100, at: "2026-11-12T00:00:00.000Z" },
    { id: "4", userId: "u2", type: "earn", points: 999, at: "2026-11-12T00:00:00.000Z" },
  ];

  it("sums a user's transactions", () => {
    expect(pointsBalance(tx, "u1")).toBe(70);
    expect(lifetimePointsEarned(tx, "u1")).toBe(170);
    expect(pointsBalance(tx, "nobody")).toBe(0);
  });

  const coupon: Coupon = {
    id: "c1",
    businessId: "b1",
    title: { en: "Rs 150 off", ur: "150 روپے رعایت" },
    detail: { en: "", ur: "" },
    costPoints: 300,
    stock: 5,
    validDays: 30,
    active: true,
  };

  it("checks balance, stock and active state", () => {
    expect(canRedeem(300, coupon)).toBeNull();
    expect(canRedeem(299, coupon)).toBe("insufficient_points");
    expect(canRedeem(1000, { ...coupon, stock: 0 })).toBe("out_of_stock");
    expect(canRedeem(1000, { ...coupon, active: false })).toBe("inactive");
  });

  it("makes readable voucher codes", () => {
    expect(makeVoucherCode()).toMatch(/^RL-[A-Z2-9]{4}-[A-Z2-9]{2}$/);
  });
});

describe("impact", () => {
  it("estimates CO2 avoided per material", () => {
    expect(co2AvoidedKg([{ category: "plastic", kg: 10 }, { category: "glass", kg: 10 }])).toBe(18);
  });

  it("counts kg only from settled pickups", () => {
    const pickups = [
      makePickup({ id: "a", status: "REWARDED", items: [{ category: "plastic", estimatedKg: 4, actualKg: 4.2, ratePkr: 70 }] }),
      makePickup({ id: "b", status: "CONFIRMED", items: [{ category: "plastic", estimatedKg: 1, actualKg: 1.1, ratePkr: 70 }] }),
      makePickup({ id: "c", status: "COLLECTED", items: [{ category: "paper", estimatedKg: 9, actualKg: 9, ratePkr: 40 }] }),
      makePickup({ id: "d", status: "CANCELLED", items: [{ category: "metal", estimatedKg: 9 }] }),
    ];
    expect(kgByCategory(pickups)).toEqual({ plastic: 5.3, paper: 0, metal: 0, glass: 0, ewaste: 0 });
  });
});
