import { describe, expect, it } from "vitest";
import {
  allowedNext,
  canTransition,
  isActive,
  isSettled,
  loopProgress,
  transition,
  TransitionError,
  TRANSITIONS,
} from "./status";
import { makePickup } from "./test-helpers";
import { PICKUP_STATUSES } from "./types";

const household = { id: "u-h1", role: "household" as const };
const collector = { id: "u-c1", role: "collector" as const };
const recycler = { id: "u-r1", role: "recycler" as const };
const admin = { id: "u-a1", role: "admin" as const };
const at = "2026-12-21T10:00:00.000Z";

describe("status transitions", () => {
  it("defines an entry for every status", () => {
    for (const s of PICKUP_STATUSES) expect(TRANSITIONS[s]).toBeDefined();
  });

  it("walks the happy path in order", () => {
    let p = makePickup();
    p = transition(p, "ACCEPTED", collector, at);
    p = transition(p, "COLLECTED", collector, at);
    p = transition(p, "CONFIRMED", household, at);
    p = transition(p, "IN_BATCH", collector, at);
    p = transition(p, "DELIVERED", recycler, at);
    p = transition(p, "REWARDED", household, at);
    expect(p.status).toBe("REWARDED");
    expect(p.events.map((e) => e.status)).toEqual([
      "REQUESTED",
      "ACCEPTED",
      "COLLECTED",
      "CONFIRMED",
      "IN_BATCH",
      "DELIVERED",
      "REWARDED",
    ]);
  });

  it("does not mutate the input pickup", () => {
    const p = makePickup();
    const next = transition(p, "ACCEPTED", collector, at);
    expect(p.status).toBe("REQUESTED");
    expect(p.events).toHaveLength(1);
    expect(next).not.toBe(p);
  });

  it("records the note on the event", () => {
    const p = transition(makePickup(), "CANCELLED", household, at, "Not at home");
    expect(p.events.at(-1)).toEqual({ status: "CANCELLED", at, by: "u-h1", note: "Not at home" });
  });

  it("rejects skipping steps", () => {
    expect(canTransition("REQUESTED", "COLLECTED")).toBe(false);
    expect(canTransition("ACCEPTED", "CONFIRMED")).toBe(false);
    expect(canTransition("CONFIRMED", "DELIVERED")).toBe(false);
    expect(() => transition(makePickup(), "DELIVERED", recycler, at)).toThrow(TransitionError);
  });

  it("enforces who can act", () => {
    expect(canTransition("REQUESTED", "ACCEPTED", "household")).toBe(false);
    expect(canTransition("REQUESTED", "ACCEPTED", "collector")).toBe(true);
    expect(canTransition("COLLECTED", "CONFIRMED", "collector")).toBe(false);
    expect(canTransition("COLLECTED", "CONFIRMED", "household")).toBe(true);
    expect(canTransition("IN_BATCH", "DELIVERED", "collector")).toBe(false);
    expect(canTransition("DISPUTED", "CONFIRMED", "household")).toBe(false);
    expect(canTransition("DISPUTED", "CONFIRMED", "admin")).toBe(true);
  });

  it("allows cancelling only before collection (or by admin on a dispute)", () => {
    expect(canTransition("REQUESTED", "CANCELLED", "household")).toBe(true);
    expect(canTransition("ACCEPTED", "CANCELLED", "collector")).toBe(true);
    expect(canTransition("COLLECTED", "CANCELLED")).toBe(false);
    expect(canTransition("CONFIRMED", "CANCELLED")).toBe(false);
    expect(canTransition("DISPUTED", "CANCELLED", "admin")).toBe(true);
    expect(canTransition("DISPUTED", "CANCELLED", "household")).toBe(false);
  });

  it("supports the dispute branch", () => {
    let p = makePickup({ status: "COLLECTED" });
    p = transition(p, "DISPUTED", household, at, "weight_low");
    expect(allowedNext(p.status).sort()).toEqual(["CANCELLED", "CONFIRMED"]);
    p = transition(p, "CONFIRMED", admin, at);
    expect(p.status).toBe("CONFIRMED");
  });

  it("treats REWARDED and CANCELLED as terminal", () => {
    expect(allowedNext("REWARDED")).toEqual([]);
    expect(allowedNext("CANCELLED")).toEqual([]);
  });
});

describe("loop progress", () => {
  it("maps statuses to stations", () => {
    expect(loopProgress(makePickup({ status: "REQUESTED" }))).toEqual({ stage: 0, closed: false, halted: null });
    expect(loopProgress(makePickup({ status: "IN_BATCH" }))).toEqual({ stage: 4, closed: false, halted: null });
  });

  it("closes on delivery and stays closed when rewarded", () => {
    expect(loopProgress(makePickup({ status: "DELIVERED" })).closed).toBe(true);
    expect(loopProgress(makePickup({ status: "REWARDED" }))).toEqual({ stage: 5, closed: true, halted: null });
  });

  it("halts a dispute at the collected station", () => {
    expect(loopProgress(makePickup({ status: "DISPUTED" }))).toEqual({ stage: 2, closed: false, halted: "disputed" });
  });

  it("halts a cancellation at the furthest station reached", () => {
    const p = makePickup({
      status: "CANCELLED",
      events: [
        { status: "REQUESTED", at, by: "u-h1" },
        { status: "ACCEPTED", at, by: "u-c1" },
        { status: "CANCELLED", at, by: "u-h1" },
      ],
    });
    expect(loopProgress(p)).toEqual({ stage: 1, closed: false, halted: "cancelled" });
  });
});

describe("status groups", () => {
  it("classifies active and settled statuses", () => {
    expect(isActive("REQUESTED")).toBe(true);
    expect(isActive("DISPUTED")).toBe(true);
    expect(isActive("CONFIRMED")).toBe(false);
    expect(isSettled("CONFIRMED")).toBe(true);
    expect(isSettled("REWARDED")).toBe(true);
    expect(isSettled("CANCELLED")).toBe(false);
    expect(isSettled("COLLECTED")).toBe(false);
  });
});
