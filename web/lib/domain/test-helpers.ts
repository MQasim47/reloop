import type { Pickup, PickupItem, PickupStatus } from "./types";

export function makePickup(overrides: Partial<Pickup> = {}): Pickup {
  const items: PickupItem[] = overrides.items ?? [{ category: "plastic", estimatedKg: 5 }];
  const status: PickupStatus = overrides.status ?? "REQUESTED";
  return {
    id: "p1",
    code: "RL-1000",
    householdId: "u-h1",
    address: { id: "a1", label: "Home", line: "House 12, Street 4", area: "Housing Society" },
    slot: { date: "2026-12-21", window: "morning" },
    items,
    status,
    events: [{ status: "REQUESTED", at: "2026-12-20T08:00:00.000Z", by: "u-h1" }],
    createdAt: "2026-12-20T08:00:00.000Z",
    declinedBy: [],
    batchIds: [],
    deliveredCategories: [],
    ...overrides,
  };
}
