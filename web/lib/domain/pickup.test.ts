import { describe, expect, it } from "vitest";
import { applyWeighing, canAcceptMore, itemAmountPkr, MAX_ACTIVE_PICKUPS, pickupTotals, roundKg, servesRequest, validateBookingItems, validateWeight } from "./pickup";
import { validateRate } from "./rates";

describe("pickup totals", () => {
  it("sums estimates, actuals and cash", () => {
    const t = pickupTotals([
      { category: "plastic", estimatedKg: 4, actualKg: 4.3, ratePkr: 70 },
      { category: "paper", estimatedKg: 6, actualKg: 5.8, ratePkr: 40 },
    ]);
    expect(t).toEqual({ estimatedKg: 10, actualKg: 10.1, cashPkr: 301 + 232, weighed: true });
  });

  it("rounds each line to whole rupees before summing", () => {
    expect(itemAmountPkr({ category: "glass", estimatedKg: 1, actualKg: 1.25, ratePkr: 14 })).toBe(18); // 17.5 → 18
    expect(itemAmountPkr({ category: "glass", estimatedKg: 1 })).toBe(0);
  });

  it("is not weighed until every item has weight and rate", () => {
    expect(pickupTotals([{ category: "plastic", estimatedKg: 4, actualKg: 4 }]).weighed).toBe(false);
    expect(pickupTotals([]).weighed).toBe(false);
  });

  it("rounds kilograms to one decimal", () => {
    expect(roundKg(0.1 + 0.2)).toBe(0.3);
    expect(roundKg(4.249)).toBe(4.2);
  });
});

describe("weight validation", () => {
  it("accepts weights from 0.1 to 500 kg", () => {
    expect(validateWeight(0.1)).toBeNull();
    expect(validateWeight(500)).toBeNull();
    expect(validateWeight(0)).toBe("too_low");
    expect(validateWeight(500.1)).toBe("too_high");
    expect(validateWeight(undefined)).toBe("missing");
    expect(validateWeight(Number.NaN)).toBe("not_a_number");
  });

  it("validates a booking", () => {
    expect(validateBookingItems([])).toBe("no_items");
    expect(validateBookingItems([{ category: "plastic", estimatedKg: 2 }, { category: "plastic", estimatedKg: 1 }])).toBe("duplicate_category");
    expect(validateBookingItems([{ category: "plastic", estimatedKg: 0 }])).toBe("estimate_too_low");
    expect(validateBookingItems([{ category: "plastic", estimatedKg: 2 }, { category: "metal", estimatedKg: 3 }])).toBeNull();
  });
});

describe("applying the collector's weighing", () => {
  it("fills actuals, keeps missing categories at zero and appends extras", () => {
    const items = applyWeighing(
      [{ category: "plastic", estimatedKg: 4 }, { category: "glass", estimatedKg: 2 }],
      [{ category: "plastic", actualKg: 4.26, ratePkr: 70 }, { category: "metal", actualKg: 1.5, ratePkr: 130 }],
    );
    expect(items).toEqual([
      { category: "plastic", estimatedKg: 4, actualKg: 4.3, ratePkr: 70 },
      { category: "glass", estimatedKg: 2, actualKg: 0, ratePkr: 0 },
      { category: "metal", estimatedKg: 0, actualKg: 1.5, ratePkr: 130 },
    ]);
  });
});

describe("rate validation", () => {
  it("requires positive rates, partner ≥ household and whole points", () => {
    expect(validateRate({ householdRatePkr: 70, partnerRatePkr: 95, pointsPerKg: 10 })).toBeNull();
    expect(validateRate({ householdRatePkr: 0, partnerRatePkr: 95, pointsPerKg: 10 })).toBe("household_rate_positive");
    expect(validateRate({ householdRatePkr: 100, partnerRatePkr: 95, pointsPerKg: 10 })).toBe("partner_below_household");
    expect(validateRate({ householdRatePkr: 70, partnerRatePkr: 95, pointsPerKg: 1.5 })).toBe("points_whole");
  });
});

describe("canAcceptMore", () => {
  it("allows up to three accepted pickups", () => {
    expect(MAX_ACTIVE_PICKUPS).toBe(3);
    expect(canAcceptMore(0)).toBe(true);
    expect(canAcceptMore(2)).toBe(true);
    expect(canAcceptMore(3)).toBe(false);
  });
});

describe("service areas", () => {
  const collector = { verification: "verified", areas: ["Housing Society", "Muslim Colony"] };
  const request = { status: "REQUESTED", address: { area: "Housing Society" }, declinedBy: [] as string[] };

  it("lets a verified collector see requests in an area they serve", () => {
    expect(servesRequest(collector, request, "c1")).toBe(true);
  });

  it("hides requests outside their areas, declined ones, taken ones and from unverified collectors", () => {
    expect(servesRequest(collector, { ...request, address: { area: "Station Road" } }, "c1")).toBe(false);
    expect(servesRequest(collector, { ...request, declinedBy: ["c1"] }, "c1")).toBe(false);
    expect(servesRequest(collector, { ...request, status: "ACCEPTED" }, "c1")).toBe(false);
    expect(servesRequest({ ...collector, verification: "pending" }, request, "c1")).toBe(false);
    expect(servesRequest(undefined, request, "c1")).toBe(false);
  });
});
