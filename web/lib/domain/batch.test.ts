import { describe, expect, it } from "vitest";
import {
  batchQrPayload,
  batchTotal,
  checkMismatch,
  groupBatchable,
  isFullyBatched,
  isFullyDelivered,
  makeBatchCode,
  parseBatchQr,
} from "./batch";
import { makePickup } from "./test-helpers";
import type { Batch } from "./types";

const confirmed = (id: string, items: { category: "plastic" | "paper" | "metal"; kg: number }[], collectorId = "c1") =>
  makePickup({
    id,
    status: "CONFIRMED",
    collectorId,
    items: items.map((i) => ({ category: i.category, estimatedKg: i.kg, actualKg: i.kg, ratePkr: 70 })),
  });

describe("batch totals", () => {
  it("sums item weights to one decimal without float drift", () => {
    expect(batchTotal([{ pickupId: "a", kg: 0.1 }, { pickupId: "b", kg: 0.2 }])).toBe(0.3);
    expect(batchTotal([{ pickupId: "a", kg: 4.25 }, { pickupId: "b", kg: 3.3 }, { pickupId: "c", kg: 12 }])).toBe(19.6);
    expect(batchTotal([])).toBe(0);
  });
});

describe("grouping confirmed pickups by material", () => {
  it("groups items of the collector's confirmed pickups by category", () => {
    const pickups = [
      confirmed("p1", [{ category: "plastic", kg: 4.2 }, { category: "paper", kg: 6 }]),
      confirmed("p2", [{ category: "plastic", kg: 3.1 }]),
      confirmed("p3", [{ category: "metal", kg: 2 }], "someone-else"),
      makePickup({ id: "p4", status: "COLLECTED", collectorId: "c1" }),
    ];
    const groups = groupBatchable(pickups, [], "c1");
    expect(groups.map((g) => g.category)).toEqual(["plastic", "paper"]);
    expect(groups[0]).toEqual({
      category: "plastic",
      items: [{ pickupId: "p1", kg: 4.2 }, { pickupId: "p2", kg: 3.1 }],
      totalKg: 7.3,
    });
  });

  it("skips categories already batched and zero-weight items", () => {
    const p1 = confirmed("p1", [{ category: "plastic", kg: 4 }, { category: "paper", kg: 0 }]);
    const batch: Batch = {
      id: "b1",
      code: "ABCDEF",
      collectorId: "c1",
      recyclerId: "r1",
      category: "plastic",
      items: [{ pickupId: "p1", kg: 4 }],
      totalKg: 4,
      status: "IN_TRANSIT",
      createdAt: "2026-12-21T00:00:00.000Z",
    };
    p1.batchIds = ["b1"];
    expect(groupBatchable([p1], [batch], "c1")).toEqual([]);
    expect(isFullyBatched(p1, [batch])).toBe(true);
  });

  it("treats a multi-material pickup as fully batched only when every material is", () => {
    const p1 = confirmed("p1", [{ category: "plastic", kg: 4 }, { category: "paper", kg: 2 }]);
    const plasticBatch: Batch = {
      id: "b1",
      code: "ABCDEF",
      collectorId: "c1",
      recyclerId: "r1",
      category: "plastic",
      items: [{ pickupId: "p1", kg: 4 }],
      totalKg: 4,
      status: "IN_TRANSIT",
      createdAt: "2026-12-21T00:00:00.000Z",
    };
    p1.batchIds = ["b1"];
    expect(isFullyBatched(p1, [plasticBatch])).toBe(false);
    expect(groupBatchable([p1], [plasticBatch], "c1").map((g) => g.category)).toEqual(["paper"]);
  });

  it("knows when every material of a pickup was delivered", () => {
    const p = confirmed("p1", [{ category: "plastic", kg: 4 }, { category: "paper", kg: 2 }]);
    expect(isFullyDelivered({ ...p, deliveredCategories: ["plastic"] })).toBe(false);
    expect(isFullyDelivered({ ...p, deliveredCategories: ["plastic", "paper"] })).toBe(true);
  });
});

describe("mismatch check (5 % threshold)", () => {
  it("does not flag an exact match", () => {
    expect(checkMismatch(100, 100)).toEqual({ variance: 0, flagged: false });
  });

  it("does not flag exactly 5 % either way", () => {
    expect(checkMismatch(100, 95).flagged).toBe(false);
    expect(checkMismatch(100, 105).flagged).toBe(false);
    expect(checkMismatch(42.6, 42.6 * 1.05).flagged).toBe(false);
  });

  it("flags anything above 5 %", () => {
    expect(checkMismatch(100, 94.9)).toEqual({ variance: -0.051, flagged: true });
    expect(checkMismatch(100, 105.1).flagged).toBe(true);
    expect(checkMismatch(20, 0).flagged).toBe(true);
  });

  it("returns a signed variance", () => {
    expect(checkMismatch(50, 47).variance).toBe(-0.06);
    expect(checkMismatch(50, 52).variance).toBe(0.04);
  });

  it("rejects invalid input", () => {
    expect(() => checkMismatch(0, 10)).toThrow(RangeError);
    expect(() => checkMismatch(10, -1)).toThrow(RangeError);
    expect(() => checkMismatch(10, Number.NaN)).toThrow(RangeError);
  });
});

describe("batch codes and QR payloads", () => {
  it("makes six-character codes without look-alike characters", () => {
    let seed = 0;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 200; i++) {
      const code = makeBatchCode(rnd);
      expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
    }
  });

  it("round-trips the QR payload and accepts a typed code", () => {
    expect(parseBatchQr(batchQrPayload("K7Q4MD"))).toBe("K7Q4MD");
    expect(parseBatchQr(" k7q-4md ")).toBe("K7Q4MD");
    expect(parseBatchQr("hello")).toBeNull();
  });
});
