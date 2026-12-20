import { describe, expect, it } from "vitest";
import { avgRequestToPickupHours, collectorEarnings, completionRate, monthlyByMaterial, startOfWeek, weeklySeries } from "./stats";
import { DEFAULT_RATES } from "./rates";
import { makePickup } from "./test-helpers";
import type { Batch, CategoryRate } from "./types";

const rates: CategoryRate[] = (Object.keys(DEFAULT_RATES) as (keyof typeof DEFAULT_RATES)[]).map((c) => ({
  category: c,
  ...DEFAULT_RATES[c],
  updatedAt: "2026-12-01T00:00:00.000Z",
}));

describe("admin KPIs", () => {
  it("computes completion rate over decided pickups", () => {
    const ps = [
      makePickup({ id: "1", status: "REWARDED" }),
      makePickup({ id: "2", status: "CONFIRMED" }),
      makePickup({ id: "3", status: "CANCELLED" }),
      makePickup({ id: "4", status: "REQUESTED" }),
    ];
    expect(completionRate(ps)).toBeCloseTo(2 / 3);
    expect(completionRate([])).toBe(0);
  });

  it("averages request-to-pickup time in hours", () => {
    const ps = [
      makePickup({
        id: "1",
        createdAt: "2026-12-01T08:00:00.000Z",
        events: [
          { status: "REQUESTED", at: "2026-12-01T08:00:00.000Z", by: "h" },
          { status: "COLLECTED", at: "2026-12-01T14:00:00.000Z", by: "c" },
        ],
      }),
      makePickup({
        id: "2",
        createdAt: "2026-12-02T08:00:00.000Z",
        events: [
          { status: "REQUESTED", at: "2026-12-02T08:00:00.000Z", by: "h" },
          { status: "COLLECTED", at: "2026-12-03T02:00:00.000Z", by: "c" },
        ],
      }),
      makePickup({ id: "3" }),
    ];
    expect(avgRequestToPickupHours(ps)).toBe(12);
    expect(avgRequestToPickupHours([makePickup()])).toBeNull();
  });

  it("starts weeks on Monday", () => {
    const monday = startOfWeek(new Date(2026, 11, 24)); // Thursday 24 Dec 2026
    expect(monday.getDay()).toBe(1);
    expect(monday.getDate()).toBe(21);
  });

  it("buckets settled pickups by week", () => {
    const now = new Date(2026, 11, 24, 12);
    const at = new Date(2026, 11, 22, 10).toISOString();
    const old = new Date(2026, 9, 1, 10).toISOString();
    const ps = [
      makePickup({
        id: "1",
        status: "REWARDED",
        items: [{ category: "plastic", estimatedKg: 3, actualKg: 3.4, ratePkr: 70 }],
        events: [{ status: "COLLECTED", at, by: "c" }],
      }),
      makePickup({ id: "2", status: "REQUESTED", events: [{ status: "COLLECTED", at, by: "c" }] }),
      makePickup({ id: "3", status: "REWARDED", events: [{ status: "COLLECTED", at: old, by: "c" }] }),
    ];
    const series = weeklySeries(ps, now, 8);
    expect(series).toHaveLength(8);
    expect(series[7].pickups).toBe(1);
    expect(series[7].kg).toBe(3.4);
    expect(series[7].byCategory.plastic).toBe(3.4);
    expect(series.slice(0, 7).every((w) => w.pickups === 0)).toBe(true);
  });
});

describe("collector earnings", () => {
  it("computes margin from received batches at partner rates", () => {
    const p = makePickup({
      id: "p1",
      collectorId: "c1",
      status: "DELIVERED",
      items: [{ category: "plastic", estimatedKg: 10, actualKg: 10, ratePkr: 70 }],
    });
    const b: Batch = {
      id: "b1",
      code: "AAAAAA",
      collectorId: "c1",
      recyclerId: "r1",
      category: "plastic",
      items: [{ pickupId: "p1", kg: 10 }],
      totalKg: 10,
      status: "RECEIVED",
      createdAt: "2026-12-01T00:00:00.000Z",
      receivedKg: 9.8,
      receivedAt: "2026-12-02T00:00:00.000Z",
    };
    const e = collectorEarnings([p], [b], rates, "c1");
    expect(e.cashPaidPkr).toBe(700);
    expect(e.partnerValuePkr).toBe(931); // 9.8 × 95
    expect(e.marginPkr).toBe(231);
    expect(e.pendingValuePkr).toBe(0);
    const inTransit = collectorEarnings([p], [{ ...b, status: "IN_TRANSIT", receivedKg: undefined }], rates, "c1");
    expect(inTransit.pendingValuePkr).toBe(950);
    expect(inTransit.marginPkr).toBe(0);
  });
});

describe("recycler monthly summary", () => {
  it("sums received kg per month and material", () => {
    const now = new Date(2026, 11, 20);
    const b = (id: string, at: Date, kg: number, category: "plastic" | "paper"): Batch => ({
      id,
      code: "AAAAAA",
      collectorId: "c1",
      recyclerId: "r1",
      category,
      items: [],
      totalKg: kg,
      status: "RECEIVED",
      createdAt: at.toISOString(),
      receivedAt: at.toISOString(),
      receivedKg: kg,
    });
    const rows = monthlyByMaterial([b("1", new Date(2026, 11, 3), 40, "plastic"), b("2", new Date(2026, 10, 3), 25.5, "paper"), b("3", new Date(2026, 11, 5), 10, "paper")], "r1", now, 3);
    expect(rows).toHaveLength(3);
    expect(rows[2].plastic).toBe(40);
    expect(rows[2].paper).toBe(10);
    expect(rows[2].total).toBe(50);
    expect(rows[1].paper).toBe(25.5);
    expect(rows[0].total).toBe(0);
  });
});
