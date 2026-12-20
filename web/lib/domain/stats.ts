import { pickupTotals, roundKg, weighedItems } from "./pickup";
import { rateFor } from "./rates";
import { eventAt, isSettled } from "./status";
import type { Batch, CategoryId, CategoryRate, Pickup } from "./types";
import { CATEGORY_IDS } from "./types";

const DAY = 86_400_000;

/** Share of decided pickups (settled or cancelled) that were settled. */
export function completionRate(pickups: readonly Pickup[]): number {
  let settled = 0;
  let decided = 0;
  for (const p of pickups) {
    if (isSettled(p.status)) {
      settled++;
      decided++;
    } else if (p.status === "CANCELLED") decided++;
  }
  return decided === 0 ? 0 : settled / decided;
}

/** Mean hours from request to collection, over pickups that were collected. */
export function avgRequestToPickupHours(pickups: readonly Pickup[]): number | null {
  const spans: number[] = [];
  for (const p of pickups) {
    const collected = eventAt(p, "COLLECTED");
    if (!collected) continue;
    spans.push((Date.parse(collected) - Date.parse(p.createdAt)) / 3_600_000);
  }
  if (spans.length === 0) return null;
  return Math.round((spans.reduce((a, b) => a + b, 0) / spans.length) * 10) / 10;
}

/** Start (Monday 00:00 local) of the week containing `d`. */
export function startOfWeek(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x;
}

export interface WeekPoint {
  weekStart: string;
  pickups: number;
  kg: number;
  byCategory: Record<CategoryId, number>;
}

/** Weekly series of settled pickups for the last `weeks` weeks (oldest first). */
export function weeklySeries(pickups: readonly Pickup[], now: Date, weeks = 8): WeekPoint[] {
  const first = startOfWeek(new Date(now.getTime() - (weeks - 1) * 7 * DAY));
  const points: WeekPoint[] = Array.from({ length: weeks }, (_, i) => {
    const ws = new Date(first);
    ws.setDate(first.getDate() + i * 7);
    return {
      weekStart: ws.toISOString(),
      pickups: 0,
      kg: 0,
      byCategory: { plastic: 0, paper: 0, metal: 0, glass: 0, ewaste: 0 },
    };
  });
  for (const p of pickups) {
    if (!isSettled(p.status)) continue;
    const at = eventAt(p, "COLLECTED") ?? p.createdAt;
    const idx = Math.floor((Date.parse(at) - first.getTime()) / (7 * DAY));
    if (idx < 0 || idx >= weeks) continue;
    const pt = points[idx];
    pt.pickups++;
    for (const item of weighedItems(p.items)) {
      pt.kg = roundKg(pt.kg + (item.actualKg ?? 0));
      pt.byCategory[item.category] = roundKg(pt.byCategory[item.category] + (item.actualKg ?? 0));
    }
  }
  return points;
}

export interface CollectorEarnings {
  kgCollected: number;
  cashPaidPkr: number;
  /** Value of received batches at partner rates (recycler weight). */
  partnerValuePkr: number;
  /** Value of collected material not yet received by a recycler, at partner rates. */
  pendingValuePkr: number;
  marginPkr: number;
  pickups: number;
}

/**
 * Collector economics: buys from households at the household rate, sells to
 * recyclers at the partner rate. Margin counts only received batches against
 * the cash paid for the material in them.
 */
export function collectorEarnings(
  pickups: readonly Pickup[],
  batches: readonly Batch[],
  rates: readonly CategoryRate[],
  collectorId: string,
  since?: Date,
): CollectorEarnings {
  const mine = pickups.filter(
    (p) => p.collectorId === collectorId && isSettled(p.status) && (!since || Date.parse(eventAt(p, "COLLECTED") ?? p.createdAt) >= since.getTime()),
  );
  let kgCollected = 0;
  let cashPaidPkr = 0;
  for (const p of mine) {
    const t = pickupTotals(p.items);
    kgCollected += t.actualKg;
    cashPaidPkr += t.cashPkr;
  }
  let partnerValuePkr = 0;
  let pendingValuePkr = 0;
  let costOfReceived = 0;
  const mineIds = new Set(mine.map((p) => p.id));
  for (const b of batches) {
    if (b.collectorId !== collectorId) continue;
    const relevant = b.items.filter((i) => mineIds.has(i.pickupId));
    if (relevant.length === 0) continue;
    const share = batchShare(b, relevant);
    const partnerRate = rateFor(rates, b.category).partnerRatePkr;
    const cost = relevant.reduce((sum, i) => {
      const p = mine.find((x) => x.id === i.pickupId);
      const item = p?.items.find((x) => x.category === b.category);
      return sum + i.kg * (item?.ratePkr ?? 0);
    }, 0);
    if (b.status === "IN_TRANSIT") {
      pendingValuePkr += share.expectedKg * partnerRate;
    } else {
      partnerValuePkr += share.receivedKg * partnerRate;
      costOfReceived += cost;
    }
  }
  return {
    kgCollected: roundKg(kgCollected),
    cashPaidPkr: Math.round(cashPaidPkr),
    partnerValuePkr: Math.round(partnerValuePkr),
    pendingValuePkr: Math.round(pendingValuePkr),
    marginPkr: Math.round(partnerValuePkr - costOfReceived),
    pickups: mine.length,
  };
}

function batchShare(b: Batch, relevant: readonly { kg: number }[]) {
  const expectedKg = relevant.reduce((s, i) => s + i.kg, 0);
  const ratio = b.totalKg > 0 ? expectedKg / b.totalKg : 0;
  return { expectedKg, receivedKg: (b.receivedKg ?? b.totalKg) * ratio };
}

/** Received kg per material per month for a recycler, last `months` months (oldest first). */
export function monthlyByMaterial(batches: readonly Batch[], recyclerId: string, now: Date, months = 6) {
  const rows = Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    const row: { month: string; total: number } & Record<CategoryId, number> = {
      month: d.toISOString(),
      total: 0,
      plastic: 0,
      paper: 0,
      metal: 0,
      glass: 0,
      ewaste: 0,
    };
    return row;
  });
  for (const b of batches) {
    if (b.recyclerId !== recyclerId || !b.receivedAt || b.receivedKg === undefined) continue;
    const d = new Date(b.receivedAt);
    const idx = (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth() + (months - 1);
    if (idx < 0 || idx >= months) continue;
    rows[idx][b.category] = roundKg(rows[idx][b.category] + b.receivedKg);
    rows[idx].total = roundKg(rows[idx].total + b.receivedKg);
  }
  return rows;
}

export function emptyByCategory(): Record<CategoryId, number> {
  return Object.fromEntries(CATEGORY_IDS.map((c) => [c, 0])) as Record<CategoryId, number>;
}
