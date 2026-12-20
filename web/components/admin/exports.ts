import type { Db } from "@/lib/data/db";
import { pickupTotals } from "@/lib/domain/pickup";
import { downloadCsv } from "@/lib/utils";

const name = (db: Db, id?: string) => (id ? (db.users.find((u) => u.id === id)?.name ?? "") : "");
const stamp = () => new Date().toISOString().slice(0, 10);

export function exportPickups(db: Db) {
  downloadCsv(`reloop-pickups-${stamp()}.csv`, [
    ["code", "status", "household", "collector", "area", "created_at", "slot_date", "window", "materials", "estimated_kg", "actual_kg", "cash_pkr", "points"],
    ...db.pickups.map((p) => {
      const t = pickupTotals(p.items);
      return [
        p.code,
        p.status,
        name(db, p.householdId),
        name(db, p.collectorId),
        p.address.area,
        p.createdAt,
        p.slot.date,
        p.slot.window,
        p.items.map((i) => i.category).join("|"),
        t.estimatedKg,
        t.weighed ? t.actualKg : "",
        t.weighed ? t.cashPkr : "",
        p.pointsAwarded ?? "",
      ];
    }),
  ]);
}

export function exportUsers(db: Db) {
  downloadCsv(`reloop-users-${stamp()}.csv`, [
    ["id", "name", "role", "phone", "area", "status", "joined"],
    ...db.users.map((u) => [u.id, u.name, u.role, u.phone, u.area, u.status, u.createdAt]),
  ]);
}

export function exportBatches(db: Db) {
  downloadCsv(`reloop-batches-${stamp()}.csv`, [
    ["code", "material", "collector", "recycler", "status", "expected_kg", "received_kg", "variance", "created_at", "received_at"],
    ...db.batches.map((b) => [
      b.code,
      b.category,
      name(db, b.collectorId),
      db.recyclers.find((r) => r.id === b.recyclerId)?.name ?? "",
      b.status,
      b.totalKg,
      b.receivedKg ?? "",
      b.variance ?? "",
      b.createdAt,
      b.receivedAt ?? "",
    ]),
  ]);
}
