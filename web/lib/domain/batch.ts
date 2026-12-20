import { roundKg, weighedItems } from "./pickup";
import { MISMATCH_THRESHOLD } from "./rates";
import type { Batch, BatchItem, CategoryId, Pickup } from "./types";

/** Categories of a pickup already placed in a batch. */
export function batchedCategories(pickup: Pickup, batches: readonly Batch[]): Set<CategoryId> {
  const set = new Set<CategoryId>();
  for (const b of batches) {
    if (pickup.batchIds.includes(b.id) && b.items.some((i) => i.pickupId === pickup.id)) set.add(b.category);
  }
  return set;
}

export interface BatchGroup {
  category: CategoryId;
  items: BatchItem[];
  totalKg: number;
}

/**
 * Groups a collector's confirmed, not-yet-batched material by category.
 * A pickup with several materials contributes to several groups.
 */
export function groupBatchable(pickups: readonly Pickup[], batches: readonly Batch[], collectorId: string): BatchGroup[] {
  const groups = new Map<CategoryId, BatchItem[]>();
  for (const p of pickups) {
    if (p.collectorId !== collectorId) continue;
    if (p.status !== "CONFIRMED") continue;
    const done = batchedCategories(p, batches);
    for (const item of weighedItems(p.items)) {
      if (done.has(item.category)) continue;
      const list = groups.get(item.category) ?? [];
      list.push({ pickupId: p.id, kg: roundKg(item.actualKg ?? 0) });
      groups.set(item.category, list);
    }
  }
  return [...groups.entries()]
    .map(([category, items]) => ({ category, items, totalKg: batchTotal(items) }))
    .sort((a, b) => b.totalKg - a.totalKg);
}

export function batchTotal(items: readonly BatchItem[]): number {
  return roundKg(items.reduce((sum, i) => sum + i.kg, 0));
}

export interface MismatchResult {
  /** Signed relative difference: (received − expected) / expected. */
  variance: number;
  flagged: boolean;
}

/**
 * Compares the recycler's received weight with the batch total.
 * Flags when the absolute difference is strictly greater than 5 %.
 */
export function checkMismatch(expectedKg: number, receivedKg: number, threshold = MISMATCH_THRESHOLD): MismatchResult {
  if (!(expectedKg > 0)) throw new RangeError("Batch total must be positive");
  if (!(receivedKg >= 0) || !Number.isFinite(receivedKg)) throw new RangeError("Received weight must be zero or more");
  const raw = (receivedKg - expectedKg) / expectedKg;
  // Round to 4 dp so 5.0000001 % from float error is not flagged.
  const variance = Math.round(raw * 10000) / 10000;
  return { variance, flagged: Math.abs(variance) > threshold };
}

/** True once every weighed category of the pickup is in some batch. */
export function isFullyBatched(pickup: Pickup, batches: readonly Batch[]): boolean {
  const done = batchedCategories(pickup, batches);
  const needed = weighedItems(pickup.items).map((i) => i.category);
  return needed.length > 0 && needed.every((c) => done.has(c));
}

/** True once every weighed category of the pickup has reached a recycler. */
export function isFullyDelivered(pickup: Pickup): boolean {
  const needed = weighedItems(pickup.items).map((i) => i.category);
  return needed.length > 0 && needed.every((c) => pickup.deliveredCategories.includes(c));
}

/** Six characters without look-alikes (no 0/O, 1/I/L). */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function makeBatchCode(random: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return code;
}

export function normaliseBatchCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Text encoded in a batch QR code. Scanners accept the plain code too. */
export function batchQrPayload(code: string): string {
  return `RELOOP:BATCH:${code}`;
}

export function parseBatchQr(payload: string): string | null {
  const trimmed = payload.trim();
  const m = /^RELOOP:BATCH:([A-Z0-9]{6})$/i.exec(trimmed);
  if (m) return m[1].toUpperCase();
  const plain = normaliseBatchCode(trimmed);
  return plain.length === 6 ? plain : null;
}
