import type { Pickup, PickupStatus, Role } from "./types";

/**
 * Allowed pickup status transitions and who may perform each one.
 *
 * REQUESTED → ACCEPTED → COLLECTED → CONFIRMED → IN_BATCH → DELIVERED → REWARDED
 * with CANCELLED (before collection, or by admin on a dispute) and DISPUTED
 * (household rejects the weights) as side branches.
 */
export const TRANSITIONS: Readonly<Record<PickupStatus, Partial<Record<PickupStatus, readonly Role[]>>>> = {
  REQUESTED: { ACCEPTED: ["collector"], CANCELLED: ["household", "admin"] },
  ACCEPTED: { COLLECTED: ["collector"], CANCELLED: ["household", "collector", "admin"] },
  COLLECTED: { CONFIRMED: ["household"], DISPUTED: ["household"] },
  DISPUTED: { CONFIRMED: ["admin"], CANCELLED: ["admin"] },
  CONFIRMED: { IN_BATCH: ["collector"] },
  IN_BATCH: { DELIVERED: ["recycler"] },
  DELIVERED: { REWARDED: ["household", "admin"] },
  REWARDED: {},
  CANCELLED: {},
};

export function allowedNext(from: PickupStatus): PickupStatus[] {
  return Object.keys(TRANSITIONS[from]) as PickupStatus[];
}

export function canTransition(from: PickupStatus, to: PickupStatus, role?: Role): boolean {
  const actors = TRANSITIONS[from][to];
  if (!actors) return false;
  return role === undefined || actors.includes(role);
}

export class TransitionError extends Error {
  constructor(
    public readonly from: PickupStatus,
    public readonly to: PickupStatus,
    public readonly role?: Role,
  ) {
    super(`Pickup cannot move from ${from} to ${to}${role ? ` as ${role}` : ""}`);
    this.name = "TransitionError";
  }
}

/** Returns a new pickup in status `to` with the event appended. Throws on an illegal move. */
export function transition(
  pickup: Pickup,
  to: PickupStatus,
  actor: { id: string; role: Role },
  at: string,
  note?: string,
): Pickup {
  if (!canTransition(pickup.status, to, actor.role)) {
    throw new TransitionError(pickup.status, to, actor.role);
  }
  return {
    ...pickup,
    status: to,
    events: [...pickup.events, { status: to, at, by: actor.id, ...(note ? { note } : {}) }],
  };
}

/** The six stations drawn on the loop tracker. */
export const LOOP_STAGES = ["REQUESTED", "ACCEPTED", "COLLECTED", "CONFIRMED", "IN_BATCH", "DELIVERED"] as const;
export type LoopStage = (typeof LOOP_STAGES)[number];

export interface LoopProgress {
  /** Index into LOOP_STAGES of the last station reached. */
  stage: number;
  /** True once waste has reached the recycler. */
  closed: boolean;
  /** Pickup stopped (cancelled) or needs attention (disputed) at `stage`. */
  halted: "cancelled" | "disputed" | null;
}

export function loopProgress(pickup: Pick<Pickup, "status" | "events">): LoopProgress {
  const { status } = pickup;
  if (status === "DELIVERED" || status === "REWARDED") {
    return { stage: LOOP_STAGES.length - 1, closed: true, halted: null };
  }
  if (status === "DISPUTED") {
    return { stage: LOOP_STAGES.indexOf("COLLECTED"), closed: false, halted: "disputed" };
  }
  if (status === "CANCELLED") {
    const reached = pickup.events
      .map((e) => LOOP_STAGES.indexOf(e.status as LoopStage))
      .filter((i) => i >= 0);
    return { stage: reached.length ? Math.max(...reached) : 0, closed: false, halted: "cancelled" };
  }
  return { stage: LOOP_STAGES.indexOf(status as LoopStage), closed: false, halted: null };
}

/** Pickups still moving towards the recycler (shown as "active"). */
export function isActive(status: PickupStatus): boolean {
  return ["REQUESTED", "ACCEPTED", "COLLECTED", "DISPUTED"].includes(status);
}

/** Pickups that finished the household's part of the loop (cash received). */
export function isSettled(status: PickupStatus): boolean {
  return ["CONFIRMED", "IN_BATCH", "DELIVERED", "REWARDED"].includes(status);
}

/** When the pickup first entered `status`, if it did. */
export function eventAt(pickup: Pick<Pickup, "events">, status: PickupStatus): string | undefined {
  return pickup.events.find((e) => e.status === status)?.at;
}
