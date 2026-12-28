import { createHash } from "node:crypto";
import type { Db } from "../db";

/**
 * The demo seed uses readable ids ("u-h-ayesha", "p-…", "cp-1"); Postgres uses UUIDs.
 * `withUuids` rewrites every id in a seeded `Db` to a deterministic UUID (the same input
 * always gives the same UUID), including ids inside notification links and parameters.
 * Node-only: used by the live seed script and by tests.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(v: string): boolean {
  return UUID.test(v);
}

/** Name-based UUID (version 5 layout, SHA-1) in a ReLoop namespace. */
export function uuidFor(name: string): string {
  const h = createHash("sha1").update(`reloop:${name}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const hex = h.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function seedIds(db: Db): string[] {
  const ids = [
    ...db.users.flatMap((u) => [u.id, ...u.addresses.map((a) => a.id)]),
    ...db.recyclers.map((r) => r.id),
    ...db.pickups.map((p) => p.id),
    ...db.batches.map((b) => b.id),
    ...db.disputes.map((d) => d.id),
    ...db.rewards.map((r) => r.id),
    ...db.businesses.map((b) => b.id),
    ...db.coupons.map((c) => c.id),
    ...db.redemptions.map((r) => r.id),
    ...db.notifications.map((n) => n.id),
    ...db.inquiries.map((i) => i.id),
  ];
  return [...new Set(ids)].filter((id) => !isUuid(id));
}

/** Returns a copy of `db` with every readable id replaced by its UUID, plus the id map. */
export function withUuids(db: Db): { db: Db; ids: Map<string, string> } {
  const ids = new Map(seedIds(db).map((id) => [id, uuidFor(id)]));
  if (ids.size === 0) return { db: structuredClone(db), ids };
  const escaped = [...ids.keys()].sort((a, b) => b.length - a.length).map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // An id is a whole JSON string value or a whole path segment of a link.
  const pattern = new RegExp(`(?<=["/])(${escaped.join("|")})(?=["/?#])`, "g");
  const json = JSON.stringify(db).replace(pattern, (m) => ids.get(m) ?? m);
  return { db: JSON.parse(json) as Db, ids };
}
