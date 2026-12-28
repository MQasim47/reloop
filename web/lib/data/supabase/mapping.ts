import type {
  Address,
  AppNotification,
  Batch,
  Business,
  CategoryId,
  CategoryRate,
  Collector,
  Coupon,
  Dispute,
  PartnerInquiry,
  Pickup,
  RecyclingPartner,
  Redemption,
  RewardTransaction,
  User,
} from "@/lib/domain/types";
import { CATEGORY_IDS, ROLES } from "@/lib/domain/types";
import { DB_VERSION, type Db } from "../db";

/**
 * Converts between the domain `Db` (nested, camelCase) and Postgres rows (flat, snake_case).
 * This file is the only place that knows both shapes; see supabase/migrations/*_schema.sql.
 *
 * - `toRows` is used by the server to diff a command's before/after state into row changes.
 * - `fromRows` builds a `Db` from rows read from Postgres (the browser snapshot, or the
 *   server's working set). Rows a user may not see are simply absent.
 */

export const TABLES = [
  "profiles",
  "addresses",
  "collectors",
  "recyclers",
  "category_rates",
  "partner_businesses",
  "coupons",
  "pickups",
  "pickup_items",
  "pickup_events",
  "batches",
  "batch_pickups",
  "disputes",
  "coupon_redemptions",
  "reward_transactions",
  "notifications",
  "partner_inquiries",
] as const;
/** Table names in foreign-key order: parents before children. */
export type Table = (typeof TABLES)[number];

export const PRIMARY_KEYS: Record<Table, readonly string[]> = {
  profiles: ["id"],
  addresses: ["id"],
  collectors: ["user_id"],
  recyclers: ["id"],
  category_rates: ["category"],
  partner_businesses: ["id"],
  coupons: ["id"],
  pickups: ["id"],
  pickup_items: ["pickup_id", "category"],
  pickup_events: ["pickup_id", "seq"],
  batches: ["id"],
  batch_pickups: ["batch_id", "pickup_id"],
  disputes: ["id"],
  coupon_redemptions: ["id"],
  reward_transactions: ["id"],
  notifications: ["id"],
  partner_inquiries: ["id"],
};

/** Tables with a `version` column (optimistic concurrency). */
export const VERSIONED: ReadonlySet<Table> = new Set<Table>(["profiles", "collectors", "recyclers", "category_rates", "pickups", "batches", "disputes", "coupons"]);

export type Row = Record<string, unknown>;
export type Rows = Record<Table, Row[]>;

export function emptyRows(): Rows {
  return Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Rows;
}

export function rowKey(table: Table, row: Row): string {
  return PRIMARY_KEYS[table].map((k) => String(row[k])).join("|");
}

/* ── Domain → rows ── */

const orNull = <T>(v: T | undefined): T | null => (v === undefined ? null : v);

export function toRows(db: Db): Rows {
  const rows = emptyRows();

  for (const u of db.users) {
    rows.profiles.push({ id: u.id, role: u.role, name: u.name, phone: u.phone, area: u.area, kind: orNull(u.kind), status: u.status, created_at: u.createdAt });
    u.addresses.forEach((a, i) =>
      rows.addresses.push({ id: a.id, user_id: u.id, position: i, label: a.label, line: a.line, area: a.area, landmark: orNull(a.landmark) }),
    );
  }

  for (const c of db.collectors) {
    rows.collectors.push({
      user_id: c.userId,
      verification: c.verification,
      cnic_masked: c.cnicMasked,
      vehicle: c.vehicle,
      areas: c.areas,
      online: c.online,
      rating: c.rating,
      years_active: c.yearsActive,
      applied_at: c.appliedAt,
      verified_at: orNull(c.verifiedAt),
    });
  }

  for (const r of db.recyclers) {
    rows.recyclers.push({
      id: r.id,
      user_id: r.userId,
      name: r.name,
      materials: r.materials,
      address: r.address,
      verification: r.verification,
      applied_at: r.appliedAt,
      verified_at: orNull(r.verifiedAt),
    });
  }

  for (const r of db.rates) {
    rows.category_rates.push({ category: r.category, household_rate_pkr: r.householdRatePkr, partner_rate_pkr: r.partnerRatePkr, points_per_kg: r.pointsPerKg, updated_at: r.updatedAt });
  }

  for (const b of db.businesses) rows.partner_businesses.push({ id: b.id, name: b.name, area: b.area, kind: b.kind, joined_at: b.joinedAt });

  for (const c of db.coupons) {
    rows.coupons.push({
      id: c.id,
      business_id: c.businessId,
      title_en: c.title.en,
      title_ur: c.title.ur,
      detail_en: c.detail.en,
      detail_ur: c.detail.ur,
      cost_points: c.costPoints,
      stock: c.stock,
      valid_days: c.validDays,
      active: c.active,
    });
  }

  for (const p of db.pickups) {
    rows.pickups.push({
      id: p.id,
      code: p.code,
      household_id: p.householdId,
      collector_id: orNull(p.collectorId),
      address_id: orNull(p.address.id || undefined),
      address_label: p.address.label,
      address_line: p.address.line,
      address_area: p.address.area,
      address_landmark: orNull(p.address.landmark),
      slot_date: p.slot.date,
      slot_window: p.slot.window,
      notes: orNull(p.notes),
      photo_path: orNull(p.photo),
      scale_photo_path: orNull(p.scalePhoto),
      status: p.status,
      declined_by: p.declinedBy,
      delivered_categories: p.deliveredCategories,
      cash_paid_pkr: orNull(p.cashPaidPkr),
      dispute_id: orNull(p.disputeId),
      points_awarded: orNull(p.pointsAwarded),
      created_at: p.createdAt,
    });
    p.items.forEach((i, position) =>
      rows.pickup_items.push({ pickup_id: p.id, category: i.category, position, estimated_kg: i.estimatedKg, actual_kg: orNull(i.actualKg), rate_pkr: orNull(i.ratePkr) }),
    );
    p.events.forEach((e, seq) => rows.pickup_events.push({ pickup_id: p.id, seq, status: e.status, at: e.at, by_user: e.by, note: orNull(e.note) }));
  }

  for (const b of db.batches) {
    rows.batches.push({
      id: b.id,
      code: b.code,
      collector_id: b.collectorId,
      recycler_id: b.recyclerId,
      category: b.category,
      total_kg: b.totalKg,
      status: b.status,
      created_at: b.createdAt,
      received_at: orNull(b.receivedAt),
      received_kg: orNull(b.receivedKg),
      variance: orNull(b.variance),
      resolution_note: b.resolution?.note ?? null,
      resolved_at: b.resolution?.at ?? null,
      resolved_by: b.resolution?.by ?? null,
    });
    b.items.forEach((i, position) => rows.batch_pickups.push({ batch_id: b.id, pickup_id: i.pickupId, position, kg: i.kg }));
  }

  for (const d of db.disputes) {
    rows.disputes.push({
      id: d.id,
      pickup_id: d.pickupId,
      raised_by: d.raisedBy,
      reason: d.reason,
      details: d.details,
      raised_at: d.at,
      status: d.status,
      outcome: d.resolution?.outcome ?? null,
      resolution_note: d.resolution?.note ?? null,
      resolved_at: d.resolution?.at ?? null,
      resolved_by: d.resolution?.by ?? null,
    });
  }

  for (const r of db.redemptions) {
    rows.coupon_redemptions.push({ id: r.id, coupon_id: r.couponId, user_id: r.userId, code: r.code, at: r.at, expires_at: r.expiresAt, used_at: orNull(r.usedAt) });
  }

  for (const t of db.rewards) {
    rows.reward_transactions.push({ id: t.id, user_id: t.userId, type: t.type, points: t.points, pickup_id: orNull(t.pickupId), redemption_id: orNull(t.redemptionId), at: t.at });
  }

  for (const n of db.notifications) {
    rows.notifications.push({ id: n.id, user_id: n.userId, kind: n.kind, params: n.params, href: orNull(n.href), at: n.at, read: n.read });
  }

  for (const i of db.inquiries) {
    rows.partner_inquiries.push({ id: i.id, name: i.name, organisation: i.organisation, type: i.type, phone: i.phone, city: i.city, message: i.message, at: i.at, handled: i.handled });
  }

  return rows;
}

/* ── Rows → domain ── */

/** Postgres timestamps come back as `2026-12-28T10:00:00+00:00` (or Date objects); the domain uses `toISOString()`. */
function ts(v: unknown): string {
  return new Date(v as string).toISOString();
}

function num(v: unknown): number {
  return typeof v === "number" ? v : Number(v);
}

function str(v: unknown): string {
  return v == null ? "" : String(v);
}

function dateOnly(v: unknown): string {
  if (v instanceof Date) return `${v.getUTCFullYear()}-${String(v.getUTCMonth() + 1).padStart(2, "0")}-${String(v.getUTCDate()).padStart(2, "0")}`;
  return String(v).slice(0, 10);
}

/** Adds `key: value` only when the value is present, so optional domain fields stay absent. */
function opt<K extends string, V>(key: K, v: unknown, map: (x: unknown) => V): { [P in K]?: V } {
  return (v === null || v === undefined ? {} : { [key]: map(v) }) as { [P in K]?: V };
}

const byTimeDesc = (field: string) => (a: Row, b: Row) => Date.parse(String(b[field])) - Date.parse(String(a[field])) || str(a.id).localeCompare(str(b.id));
const byTimeAsc = (field: string) => (a: Row, b: Row) => Date.parse(String(a[field])) - Date.parse(String(b[field])) || str(a.id).localeCompare(str(b.id));
const byNum = (field: string) => (a: Row, b: Row) => num(a[field]) - num(b[field]);

function groupBy(rows: Row[], field: string): Map<string, Row[]> {
  const m = new Map<string, Row[]>();
  for (const r of rows) {
    const k = str(r[field]);
    const list = m.get(k);
    if (list) list.push(r);
    else m.set(k, [r]);
  }
  return m;
}

export function fromRows(input: Partial<Rows>, seededAt = new Date().toISOString()): Db {
  const rows = { ...emptyRows(), ...input };
  const addressesByUser = groupBy([...rows.addresses].sort(byNum("position")), "user_id");

  const users: User[] = [...rows.profiles]
    .filter((p) => (ROLES as readonly string[]).includes(str(p.role)))
    .sort(byTimeAsc("created_at"))
    .map((p) => ({
      id: str(p.id),
      role: p.role as User["role"],
      name: str(p.name),
      phone: str(p.phone),
      area: str(p.area),
      createdAt: ts(p.created_at),
      status: p.status as User["status"],
      ...opt("kind", p.kind, (v) => v as "home" | "shop"),
      addresses: (addressesByUser.get(str(p.id)) ?? []).map(
        (a): Address => ({ id: str(a.id), label: str(a.label), line: str(a.line), area: str(a.area), ...opt("landmark", a.landmark, str) }),
      ),
    }));

  const collectors: Collector[] = [...rows.collectors].sort(byTimeAsc("applied_at")).map((c) => ({
    userId: str(c.user_id),
    verification: c.verification as Collector["verification"],
    cnicMasked: str(c.cnic_masked),
    vehicle: str(c.vehicle),
    areas: (c.areas as string[]) ?? [],
    online: !!c.online,
    rating: num(c.rating),
    appliedAt: ts(c.applied_at),
    ...opt("verifiedAt", c.verified_at, ts),
    yearsActive: num(c.years_active),
  }));

  const recyclers: RecyclingPartner[] = [...rows.recyclers].sort(byTimeAsc("applied_at")).map((r) => ({
    id: str(r.id),
    userId: str(r.user_id),
    name: str(r.name),
    materials: (r.materials as CategoryId[]) ?? [],
    address: str(r.address),
    verification: r.verification as RecyclingPartner["verification"],
    appliedAt: ts(r.applied_at),
    ...opt("verifiedAt", r.verified_at, ts),
  }));

  const rates: CategoryRate[] = [...rows.category_rates]
    .sort((a, b) => CATEGORY_IDS.indexOf(a.category as CategoryId) - CATEGORY_IDS.indexOf(b.category as CategoryId))
    .map((r) => ({
      category: r.category as CategoryId,
      householdRatePkr: num(r.household_rate_pkr),
      partnerRatePkr: num(r.partner_rate_pkr),
      pointsPerKg: num(r.points_per_kg),
      updatedAt: ts(r.updated_at),
    }));

  const businesses: Business[] = [...rows.partner_businesses].sort(byTimeDesc("joined_at")).map((b) => ({
    id: str(b.id),
    name: str(b.name),
    area: str(b.area),
    kind: b.kind as Business["kind"],
    joinedAt: ts(b.joined_at),
  }));

  const coupons: Coupon[] = [...rows.coupons]
    .sort((a, b) => (b.created_at && a.created_at ? Date.parse(String(b.created_at)) - Date.parse(String(a.created_at)) : 0) || num(a.cost_points) - num(b.cost_points))
    .map((c) => ({
      id: str(c.id),
      businessId: str(c.business_id),
      title: { en: str(c.title_en), ur: str(c.title_ur) },
      detail: { en: str(c.detail_en), ur: str(c.detail_ur) },
      costPoints: num(c.cost_points),
      stock: num(c.stock),
      validDays: num(c.valid_days),
      active: !!c.active,
    }));

  // Batches before pickups: a pickup's batchIds come from batch_pickups, oldest batch first.
  // (batchIds is used as a set everywhere, so this order is only for stable output.)
  const batchRows = [...rows.batches].sort(byTimeDesc("created_at"));
  const batchCreated = new Map(batchRows.map((b) => [str(b.id), Date.parse(String(b.created_at))]));
  const linksByBatch = groupBy([...rows.batch_pickups].sort(byNum("position")), "batch_id");
  const linksByPickup = groupBy(rows.batch_pickups, "pickup_id");

  const batches: Batch[] = batchRows.map((b) => ({
    id: str(b.id),
    code: str(b.code),
    collectorId: str(b.collector_id),
    recyclerId: str(b.recycler_id),
    category: b.category as CategoryId,
    items: (linksByBatch.get(str(b.id)) ?? []).map((l) => ({ pickupId: str(l.pickup_id), kg: num(l.kg) })),
    totalKg: num(b.total_kg),
    status: b.status as Batch["status"],
    createdAt: ts(b.created_at),
    ...opt("receivedAt", b.received_at, ts),
    ...opt("receivedKg", b.received_kg, num),
    ...opt("variance", b.variance, num),
    ...(b.resolved_at ? { resolution: { note: str(b.resolution_note), at: ts(b.resolved_at), by: str(b.resolved_by) } } : {}),
  }));

  const itemsByPickup = groupBy([...rows.pickup_items].sort(byNum("position")), "pickup_id");
  const eventsByPickup = groupBy([...rows.pickup_events].sort(byNum("seq")), "pickup_id");

  const pickups: Pickup[] = [...rows.pickups].sort(byTimeDesc("created_at")).map((p) => ({
    id: str(p.id),
    code: str(p.code),
    householdId: str(p.household_id),
    ...opt("collectorId", p.collector_id, str),
    address: {
      id: str(p.address_id),
      label: str(p.address_label),
      line: str(p.address_line),
      area: str(p.address_area),
      ...opt("landmark", p.address_landmark, str),
    },
    slot: { date: dateOnly(p.slot_date), window: p.slot_window as Pickup["slot"]["window"] },
    items: (itemsByPickup.get(str(p.id)) ?? []).map((i) => ({
      category: i.category as CategoryId,
      estimatedKg: num(i.estimated_kg),
      ...opt("actualKg", i.actual_kg, num),
      ...opt("ratePkr", i.rate_pkr, num),
    })),
    ...opt("notes", p.notes, str),
    ...opt("photo", p.photo_path, str),
    ...opt("scalePhoto", p.scale_photo_path, str),
    status: p.status as Pickup["status"],
    events: (eventsByPickup.get(str(p.id)) ?? []).map((e) => ({
      status: e.status as Pickup["status"],
      at: ts(e.at),
      by: str(e.by_user),
      ...opt("note", e.note, str),
    })),
    createdAt: ts(p.created_at),
    declinedBy: (p.declined_by as string[]) ?? [],
    batchIds: (linksByPickup.get(str(p.id)) ?? [])
      .map((l) => str(l.batch_id))
      .sort((a, b) => (batchCreated.get(a) ?? 0) - (batchCreated.get(b) ?? 0)),
    deliveredCategories: (p.delivered_categories as CategoryId[]) ?? [],
    ...opt("cashPaidPkr", p.cash_paid_pkr, num),
    ...opt("disputeId", p.dispute_id, str),
    ...opt("pointsAwarded", p.points_awarded, num),
  }));

  const disputes: Dispute[] = [...rows.disputes].sort(byTimeDesc("raised_at")).map((d) => ({
    id: str(d.id),
    pickupId: str(d.pickup_id),
    raisedBy: str(d.raised_by),
    reason: d.reason as Dispute["reason"],
    details: str(d.details),
    at: ts(d.raised_at),
    status: d.status as Dispute["status"],
    ...(d.resolved_at
      ? { resolution: { outcome: d.outcome as NonNullable<Dispute["resolution"]>["outcome"], note: str(d.resolution_note), at: ts(d.resolved_at), by: str(d.resolved_by) } }
      : {}),
  }));

  const redemptions: Redemption[] = [...rows.coupon_redemptions].sort(byTimeDesc("at")).map((r) => ({
    id: str(r.id),
    couponId: str(r.coupon_id),
    userId: str(r.user_id),
    code: str(r.code),
    at: ts(r.at),
    expiresAt: ts(r.expires_at),
    ...opt("usedAt", r.used_at, ts),
  }));

  const rewards: RewardTransaction[] = [...rows.reward_transactions].sort(byTimeDesc("at")).map((t) => ({
    id: str(t.id),
    userId: str(t.user_id),
    type: t.type as RewardTransaction["type"],
    points: num(t.points),
    ...opt("pickupId", t.pickup_id, str),
    ...opt("redemptionId", t.redemption_id, str),
    at: ts(t.at),
  }));

  const notifications: AppNotification[] = [...rows.notifications].sort(byTimeDesc("at")).map((n) => ({
    id: str(n.id),
    userId: str(n.user_id),
    kind: n.kind as AppNotification["kind"],
    params: (typeof n.params === "string" ? JSON.parse(n.params) : n.params ?? {}) as AppNotification["params"],
    ...opt("href", n.href, str),
    at: ts(n.at),
    read: !!n.read,
  }));

  const inquiries: PartnerInquiry[] = [...rows.partner_inquiries].sort(byTimeDesc("at")).map((i) => ({
    id: str(i.id),
    name: str(i.name),
    organisation: str(i.organisation),
    type: i.type as PartnerInquiry["type"],
    phone: str(i.phone),
    city: str(i.city),
    message: str(i.message),
    at: ts(i.at),
    handled: !!i.handled,
  }));

  return {
    version: DB_VERSION,
    seededAt,
    users,
    collectors,
    recyclers,
    pickups,
    batches,
    rewards,
    businesses,
    coupons,
    redemptions,
    notifications,
    disputes,
    rates,
    inquiries,
  };
}
