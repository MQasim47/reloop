import { checkMismatch, groupBatchable, isFullyBatched, isFullyDelivered, makeBatchCode, normaliseBatchCode } from "@/lib/domain/batch";
import { applyWeighing, canAcceptMore, pickupTotals, validateBookingItems, validateWeight } from "@/lib/domain/pickup";
import { canRedeem, makeVoucherCode, pointsForItems } from "@/lib/domain/points";
import { validateRate, WELCOME_BONUS_POINTS } from "@/lib/domain/rates";
import { transition } from "@/lib/domain/status";
import type {
  Address,
  AppNotification,
  Business,
  CategoryId,
  CategoryRate,
  Coupon,
  DisputeReason,
  PartnerInquiry,
  Pickup,
  User,
  Verification,
} from "@/lib/domain/types";
import type { Db } from "./db";
import { RepoError, type Actor, type BookPickupInput, type WeighInput } from "./repository";

/**
 * Every state change in ReLoop, as a pure function over a `Db` draft.
 *
 * Both data modes run these same functions:
 * - demo: `LocalRepository` applies them to the localStorage database;
 * - live: the server loads the rows a command needs, applies the command,
 *   diffs the result and commits it to Postgres in one transaction.
 *
 * A command mutates `db` in place and returns its result, or throws `RepoError`.
 * It never reads the clock or makes ids itself, so the caller controls both.
 */
export interface CommandContext {
  now(): string;
  uid(prefix: string): string;
}

type DisputeOutcome = "upheld_collector" | "adjusted" | "cancelled";

export interface RegisterInput {
  id: string;
  role: User["role"];
  name: string;
  phone: string;
  area: string;
  kind?: "home" | "shop";
  collector?: { vehicle: string; areas: string[]; cnicMasked: string; yearsActive: number };
  recycler?: { name: string; materials: CategoryId[]; address: string; verified: boolean };
}

function findPickup(db: Db, id: string): Pickup {
  const p = db.pickups.find((x) => x.id === id);
  if (!p) throw new RepoError("pickup_not_found");
  return p;
}

function replacePickup(db: Db, next: Pickup) {
  db.pickups = db.pickups.map((p) => (p.id === next.id ? next : p));
}

function notifier(db: Db, ctx: CommandContext) {
  return (userId: string, kind: AppNotification["kind"], params: AppNotification["params"], href?: string) => {
    db.notifications.unshift({ id: ctx.uid("n"), userId, kind, params, at: ctx.now(), read: false, ...(href ? { href } : {}) });
  };
}

function userName(db: Db, id?: string) {
  return db.users.find((u) => u.id === id)?.name ?? "";
}

function admins(db: Db) {
  return db.users.filter((u) => u.role === "admin").map((u) => u.id);
}

function nextPickupCode(db: Db) {
  const used = new Set(db.pickups.map((p) => p.code));
  let n = 4800 + db.pickups.length;
  while (used.has(`RL-${n}`)) n++;
  return `RL-${n}`;
}

/** True if any batch holding this pickup is flagged and unresolved. */
function pointsHeld(db: Db, p: Pickup) {
  return db.batches.some((b) => p.batchIds.includes(b.id) && b.status === "FLAGGED");
}

/** Called whenever a batch is received or a flag is resolved: tells households their points are ready. */
function announcePoints(db: Db, ctx: CommandContext, p: Pickup) {
  if (p.status !== "DELIVERED") return;
  const notify = notifier(db, ctx);
  const href = `/household/pickups/${p.id}`;
  if (pointsHeld(db, p)) notify(p.householdId, "points_held", { code: p.code }, href);
  else notify(p.householdId, "points_ready", { code: p.code, points: pointsForItems(p.items, db.rates) }, href);
}

export const commands = {
  /* ── Pickups ── */

  "pickups.book"(db: Db, ctx: CommandContext, input: BookPickupInput): Pickup {
    const err = validateBookingItems(input.items);
    if (err) throw new RepoError(err);
    const notify = notifier(db, ctx);
    const at = ctx.now();
    const pickup: Pickup = {
      id: ctx.uid("p"),
      code: nextPickupCode(db),
      householdId: input.householdId,
      address: input.address,
      slot: input.slot,
      items: input.items.map((i) => ({ category: i.category, estimatedKg: i.estimatedKg })),
      ...(input.notes ? { notes: input.notes } : {}),
      ...(input.photo ? { photo: input.photo } : {}),
      status: "REQUESTED",
      events: [{ status: "REQUESTED", at, by: input.householdId }],
      createdAt: at,
      declinedBy: [],
      batchIds: [],
      deliveredCategories: [],
    };
    db.pickups.unshift(pickup);
    for (const c of db.collectors) {
      if (c.verification === "verified" && c.online) notify(c.userId, "pickup_requested", { area: input.address.area }, "/collector");
    }
    return pickup;
  },

  "pickups.cancel"(db: Db, ctx: CommandContext, pickupId: string, actor: Actor, reason?: string): Pickup {
    const p = findPickup(db, pickupId);
    if (actor.role === "household" && p.householdId !== actor.id) throw new RepoError("forbidden");
    if (actor.role === "collector" && p.collectorId !== actor.id) throw new RepoError("forbidden");
    const next = transition(p, "CANCELLED", actor, ctx.now(), reason);
    replacePickup(db, next);
    const other = actor.role === "household" ? p.collectorId : p.householdId;
    if (other) notifier(db, ctx)(other, "pickup_cancelled", { code: p.code }, actor.role === "household" ? "/collector" : `/household/pickups/${p.id}`);
    return next;
  },

  "pickups.accept"(db: Db, ctx: CommandContext, pickupId: string, collectorId: string): Pickup {
    const c = db.collectors.find((x) => x.userId === collectorId);
    if (!c || c.verification !== "verified") throw new RepoError("not_verified");
    const p = findPickup(db, pickupId);
    if (p.status !== "REQUESTED") throw new RepoError("already_taken");
    const active = db.pickups.filter((x) => x.collectorId === collectorId && x.status === "ACCEPTED").length;
    if (!canAcceptMore(active)) throw new RepoError("active_limit");
    const next = { ...transition(p, "ACCEPTED", { id: collectorId, role: "collector" }, ctx.now()), collectorId };
    replacePickup(db, next);
    notifier(db, ctx)(p.householdId, "pickup_accepted", { collector: userName(db, collectorId), code: p.code }, `/household/pickups/${p.id}`);
    return next;
  },

  "pickups.decline"(db: Db, _ctx: CommandContext, pickupId: string, collectorId: string): void {
    const p = findPickup(db, pickupId);
    if (!p.declinedBy.includes(collectorId)) replacePickup(db, { ...p, declinedBy: [...p.declinedBy, collectorId] });
  },

  "pickups.recordWeights"(db: Db, ctx: CommandContext, pickupId: string, collectorId: string, weights: WeighInput[], scalePhoto?: string): Pickup {
    for (const w of weights) {
      if (validateWeight(w.actualKg)) throw new RepoError("weight");
      if (!(w.ratePkr >= 0)) throw new RepoError("rate");
    }
    const p = findPickup(db, pickupId);
    if (p.collectorId !== collectorId) throw new RepoError("forbidden");
    const items = applyWeighing(p.items, weights);
    const totals = pickupTotals(items);
    const next: Pickup = {
      ...transition(p, "COLLECTED", { id: collectorId, role: "collector" }, ctx.now()),
      items,
      cashPaidPkr: totals.cashPkr,
      ...(scalePhoto ? { scalePhoto } : {}),
    };
    replacePickup(db, next);
    notifier(db, ctx)(p.householdId, "pickup_collected", { collector: userName(db, collectorId), kg: totals.actualKg, code: p.code }, `/household/pickups/${p.id}`);
    return next;
  },

  "pickups.confirm"(db: Db, ctx: CommandContext, pickupId: string, householdId: string): Pickup {
    const p = findPickup(db, pickupId);
    if (p.householdId !== householdId) throw new RepoError("forbidden");
    const next = transition(p, "CONFIRMED", { id: householdId, role: "household" }, ctx.now());
    replacePickup(db, next);
    if (p.collectorId) notifier(db, ctx)(p.collectorId, "pickup_confirmed", { household: userName(db, householdId), code: p.code }, "/collector/batches");
    return next;
  },

  "pickups.dispute"(db: Db, ctx: CommandContext, pickupId: string, householdId: string, reason: DisputeReason, details: string) {
    const p = findPickup(db, pickupId);
    if (p.householdId !== householdId) throw new RepoError("forbidden");
    const notify = notifier(db, ctx);
    const dispute = { id: ctx.uid("d"), pickupId, raisedBy: householdId, reason, details, at: ctx.now(), status: "open" as const };
    const next = { ...transition(p, "DISPUTED", { id: householdId, role: "household" }, dispute.at, reason), disputeId: dispute.id };
    replacePickup(db, next);
    db.disputes.unshift(dispute);
    if (p.collectorId) notify(p.collectorId, "pickup_disputed", { code: p.code }, "/collector/active");
    for (const a of admins(db)) notify(a, "pickup_disputed", { code: p.code }, "/admin/disputes");
    return dispute;
  },

  "pickups.collectPoints"(db: Db, ctx: CommandContext, pickupId: string, householdId: string): number {
    const p = findPickup(db, pickupId);
    if (p.householdId !== householdId) throw new RepoError("forbidden");
    if (pointsHeld(db, p)) throw new RepoError("points_held");
    const points = pointsForItems(p.items, db.rates);
    const at = ctx.now();
    const next = { ...transition(p, "REWARDED", { id: householdId, role: "household" }, at), pointsAwarded: points };
    replacePickup(db, next);
    db.rewards.unshift({ id: ctx.uid("t"), userId: householdId, type: "earn", points, pickupId, at });
    return points;
  },

  /* ── Batches ── */

  "batches.create"(db: Db, ctx: CommandContext, collectorId: string, category: CategoryId, recyclerId: string) {
    const recycler = db.recyclers.find((r) => r.id === recyclerId);
    if (!recycler || recycler.verification !== "verified" || !recycler.materials.includes(category)) throw new RepoError("recycler_invalid");
    const group = groupBatchable(db.pickups, db.batches, collectorId).find((g) => g.category === category);
    if (!group || group.items.length === 0) throw new RepoError("nothing_to_batch");
    const used = new Set(db.batches.map((b) => b.code));
    let code = makeBatchCode();
    while (used.has(code)) code = makeBatchCode();
    const at = ctx.now();
    const batch = {
      id: ctx.uid("b"),
      code,
      collectorId,
      recyclerId,
      category,
      items: group.items,
      totalKg: group.totalKg,
      status: "IN_TRANSIT" as const,
      createdAt: at,
    };
    db.batches.unshift(batch);
    for (const item of group.items) {
      const p = findPickup(db, item.pickupId);
      const withBatch = { ...p, batchIds: [...p.batchIds, batch.id] };
      const next = isFullyBatched(withBatch, db.batches) ? transition(withBatch, "IN_BATCH", { id: collectorId, role: "collector" }, at) : withBatch;
      replacePickup(db, next);
    }
    notifier(db, ctx)(recycler.userId, "batch_incoming", { batch: code, kg: group.totalKg, material: category }, "/recycler");
    return batch;
  },

  /** Read-only: finds a batch on its way to this recycler. */
  "batches.findIncomingByCode"(db: Db, _ctx: CommandContext, code: string, recyclerUserId: string) {
    const clean = normaliseBatchCode(code);
    const recycler = db.recyclers.find((r) => r.userId === recyclerUserId);
    const batch = db.batches.find((b) => b.code === clean && b.recyclerId === recycler?.id);
    if (!batch) throw new RepoError("batchCodeNotFound", { code: clean });
    if (batch.status !== "IN_TRANSIT") throw new RepoError("batchAlreadyReceived", { code: clean });
    return { ...batch };
  },

  "batches.receive"(db: Db, ctx: CommandContext, batchId: string, recyclerUserId: string, receivedKg: number) {
    const batch = db.batches.find((b) => b.id === batchId);
    const recycler = db.recyclers.find((r) => r.userId === recyclerUserId);
    if (!batch || !recycler || batch.recyclerId !== recycler.id) throw new RepoError("batchCodeNotFound", { code: batch?.code ?? "" });
    if (batch.status !== "IN_TRANSIT") throw new RepoError("batchAlreadyReceived", { code: batch.code });
    const notify = notifier(db, ctx);
    const { variance, flagged } = checkMismatch(batch.totalKg, receivedKg);
    const at = ctx.now();
    Object.assign(batch, { status: flagged ? "FLAGGED" : "RECEIVED", receivedAt: at, receivedKg, variance });
    for (const item of batch.items) {
      const p = findPickup(db, item.pickupId);
      const withDelivery = { ...p, deliveredCategories: [...new Set([...p.deliveredCategories, batch.category])] };
      let next = withDelivery;
      if (isFullyDelivered(withDelivery) && withDelivery.status === "IN_BATCH") {
        next = transition(withDelivery, "DELIVERED", { id: recyclerUserId, role: "recycler" }, at);
        notify(p.householdId, "pickup_delivered", { code: p.code }, `/household/pickups/${p.id}`);
      }
      replacePickup(db, next);
      announcePoints(db, ctx, next);
    }
    const pct = `${(variance * 100).toFixed(1)}%`;
    notify(batch.collectorId, flagged ? "batch_flagged" : "batch_received", { batch: batch.code, kg: receivedKg, variance: pct }, `/collector/batches/${batch.id}`);
    if (flagged) for (const a of admins(db)) notify(a, "batch_flagged", { batch: batch.code, variance: pct }, "/admin/disputes");
    return { batch: { ...batch }, variance, flagged };
  },

  "batches.resolveFlag"(db: Db, ctx: CommandContext, batchId: string, adminId: string, note: string) {
    const batch = db.batches.find((b) => b.id === batchId);
    if (!batch || batch.status !== "FLAGGED") throw new RepoError("not_flagged");
    batch.status = "RESOLVED";
    batch.resolution = { note, at: ctx.now(), by: adminId };
    for (const item of batch.items) {
      const p = findPickup(db, item.pickupId);
      if (p.status === "DELIVERED" && !pointsHeld(db, p)) announcePoints(db, ctx, p);
    }
    return { ...batch };
  },

  /* ── Admin ── */

  "admin.resolveDispute"(
    db: Db,
    ctx: CommandContext,
    disputeId: string,
    adminId: string,
    outcome: DisputeOutcome,
    note: string,
    adjusted?: { category: CategoryId; actualKg: number }[],
  ) {
    const d = db.disputes.find((x) => x.id === disputeId);
    if (!d || d.status !== "open") throw new RepoError("dispute_closed");
    const p = findPickup(db, d.pickupId);
    const at = ctx.now();
    let next: Pickup;
    if (outcome === "cancelled") {
      next = transition(p, "CANCELLED", { id: adminId, role: "admin" }, at, note);
    } else {
      let items = p.items;
      if (outcome === "adjusted" && adjusted) {
        items = p.items.map((i) => {
          const a = adjusted.find((x) => x.category === i.category);
          return a ? { ...i, actualKg: a.actualKg } : i;
        });
      }
      next = { ...transition(p, "CONFIRMED", { id: adminId, role: "admin" }, at, note), items, cashPaidPkr: pickupTotals(items).cashPkr };
    }
    replacePickup(db, next);
    d.status = "resolved";
    d.resolution = { outcome, note, at, by: adminId };
    const notify = notifier(db, ctx);
    notify(p.householdId, "dispute_resolved", { code: p.code }, `/household/pickups/${p.id}`);
    if (p.collectorId) notify(p.collectorId, "dispute_resolved", { code: p.code }, "/collector/active");
    return { ...d };
  },

  "admin.verifyCollector"(db: Db, ctx: CommandContext, userId: string, decision: Exclude<Verification, "pending">): void {
    const c = db.collectors.find((x) => x.userId === userId);
    if (!c) throw new RepoError("not_found");
    c.verification = decision;
    if (decision === "verified") {
      c.verifiedAt = ctx.now();
      notifier(db, ctx)(userId, "verification_approved", {}, "/collector");
    }
  },

  "admin.verifyRecycler"(db: Db, ctx: CommandContext, recyclerId: string, decision: Exclude<Verification, "pending">): void {
    const r = db.recyclers.find((x) => x.id === recyclerId);
    if (!r) throw new RepoError("not_found");
    r.verification = decision;
    if (decision === "verified") {
      r.verifiedAt = ctx.now();
      notifier(db, ctx)(r.userId, "verification_approved", {}, "/recycler");
    }
  },

  "admin.setUserStatus"(db: Db, _ctx: CommandContext, userId: string, status: User["status"]): void {
    const u = db.users.find((x) => x.id === userId);
    if (!u) throw new RepoError("not_found");
    u.status = status;
  },

  "admin.updateRate"(db: Db, ctx: CommandContext, category: CategoryId, patch: Pick<CategoryRate, "householdRatePkr" | "partnerRatePkr" | "pointsPerKg">): CategoryRate {
    const err = validateRate(patch);
    if (err) throw new RepoError(err);
    const rate = { category, ...patch, updatedAt: ctx.now() };
    db.rates = db.rates.some((r) => r.category === category) ? db.rates.map((r) => (r.category === category ? rate : r)) : [...db.rates, rate];
    return rate;
  },

  "admin.saveCoupon"(db: Db, ctx: CommandContext, coupon: Omit<Coupon, "id"> & { id?: string }): Coupon {
    const saved = { ...coupon, id: coupon.id ?? ctx.uid("cp") };
    db.coupons = db.coupons.some((c) => c.id === saved.id) ? db.coupons.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...db.coupons];
    return saved;
  },

  "admin.setCouponActive"(db: Db, _ctx: CommandContext, couponId: string, active: boolean): void {
    const c = db.coupons.find((x) => x.id === couponId);
    if (c) c.active = active;
  },

  "admin.addBusiness"(db: Db, ctx: CommandContext, business: Omit<Business, "id" | "joinedAt">): Business {
    const saved = { ...business, id: ctx.uid("biz"), joinedAt: ctx.now() };
    db.businesses.unshift(saved);
    return saved;
  },

  "admin.markInquiryHandled"(db: Db, _ctx: CommandContext, inquiryId: string, handled: boolean): void {
    const i = db.inquiries.find((x) => x.id === inquiryId);
    if (i) i.handled = handled;
  },

  /* ── Account ── */

  /** Creates the profile for a new account (live sign-up, or an account an admin creates). */
  "account.register"(db: Db, ctx: CommandContext, input: RegisterInput): User {
    if (db.users.some((u) => u.id === input.id)) throw new RepoError("already_registered");
    const at = ctx.now();
    const user: User = {
      id: input.id,
      role: input.role,
      name: input.name,
      phone: input.phone,
      area: input.area,
      createdAt: at,
      status: "active",
      ...(input.role === "household" ? { kind: input.kind ?? "home" } : {}),
      addresses: [],
    };
    db.users.push(user);
    if (input.role === "household") db.rewards.unshift({ id: ctx.uid("t"), userId: user.id, type: "bonus", points: WELCOME_BONUS_POINTS, at });
    if (input.role === "collector") {
      const c = input.collector ?? { vehicle: "Handcart", areas: [input.area], cnicMasked: "", yearsActive: 0 };
      db.collectors.push({ userId: user.id, verification: "pending", cnicMasked: c.cnicMasked, vehicle: c.vehicle, areas: c.areas, online: false, rating: 0, appliedAt: at, yearsActive: c.yearsActive });
    }
    if (input.role === "recycler") {
      const r = input.recycler ?? { name: input.name, materials: [], address: input.area, verified: false };
      db.recyclers.push({
        id: ctx.uid("r"),
        userId: user.id,
        name: r.name,
        materials: r.materials,
        address: r.address,
        verification: r.verified ? "verified" : "pending",
        appliedAt: at,
        ...(r.verified ? { verifiedAt: at } : {}),
      });
    }
    return user;
  },

  "account.updateProfile"(db: Db, _ctx: CommandContext, userId: string, patch: Partial<Pick<User, "name" | "kind">>): User {
    const u = db.users.find((x) => x.id === userId);
    if (!u) throw new RepoError("not_found");
    Object.assign(u, patch);
    return { ...u };
  },

  "account.saveAddress"(db: Db, ctx: CommandContext, userId: string, address: Omit<Address, "id"> & { id?: string }): Address {
    const u = db.users.find((x) => x.id === userId);
    if (!u) throw new RepoError("not_found");
    const saved = { ...address, id: address.id ?? ctx.uid("a") };
    u.addresses = u.addresses.some((a) => a.id === saved.id) ? u.addresses.map((a) => (a.id === saved.id ? saved : a)) : [...u.addresses, saved];
    return saved;
  },

  "account.removeAddress"(db: Db, _ctx: CommandContext, userId: string, addressId: string): void {
    const u = db.users.find((x) => x.id === userId);
    if (u) u.addresses = u.addresses.filter((a) => a.id !== addressId);
  },

  "account.setCollectorOnline"(db: Db, _ctx: CommandContext, userId: string, online: boolean): void {
    const c = db.collectors.find((x) => x.userId === userId);
    if (c) c.online = online;
  },

  /* ── Rewards ── */

  "rewards.redeem"(db: Db, ctx: CommandContext, userId: string, couponId: string) {
    const coupon = db.coupons.find((c) => c.id === couponId);
    if (!coupon) throw new RepoError("not_found");
    const balance = db.rewards.filter((t) => t.userId === userId).reduce((s, t) => s + t.points, 0);
    const err = canRedeem(balance, coupon);
    if (err) throw new RepoError(err);
    const at = new Date(ctx.now());
    const used = new Set(db.redemptions.map((r) => r.code));
    let code = makeVoucherCode();
    while (used.has(code)) code = makeVoucherCode();
    const redemption = {
      id: ctx.uid("rd"),
      couponId,
      userId,
      code,
      at: at.toISOString(),
      expiresAt: new Date(at.getTime() + coupon.validDays * 86_400_000).toISOString(),
    };
    db.redemptions.unshift(redemption);
    coupon.stock -= 1;
    db.rewards.unshift({ id: ctx.uid("t"), userId, type: "redeem", points: -coupon.costPoints, redemptionId: redemption.id, at: redemption.at });
    notifier(db, ctx)(userId, "coupon_redeemed", { title: coupon.title.en, couponId: coupon.id }, "/household/rewards");
    return redemption;
  },

  "rewards.markUsed"(db: Db, ctx: CommandContext, redemptionId: string, userId: string): void {
    const r = db.redemptions.find((x) => x.id === redemptionId && x.userId === userId);
    if (r && !r.usedAt) r.usedAt = ctx.now();
  },

  /* ── Notifications ── */

  "notifications.markRead"(db: Db, _ctx: CommandContext, notificationId: string): void {
    const n = db.notifications.find((x) => x.id === notificationId);
    if (n) n.read = true;
  },

  "notifications.markAllRead"(db: Db, _ctx: CommandContext, userId: string): void {
    for (const n of db.notifications) if (n.userId === userId) n.read = true;
  },

  /* ── Public ── */

  "public.submitInquiry"(db: Db, ctx: CommandContext, input: Omit<PartnerInquiry, "id" | "at" | "handled">): PartnerInquiry {
    const saved = { ...input, id: ctx.uid("iq"), at: ctx.now(), handled: false };
    db.inquiries.unshift(saved);
    return saved;
  },
};

export type Commands = typeof commands;
export type CommandName = keyof Commands;
/** The arguments a command takes after `(db, ctx)`. */
export type CommandArgs<K extends CommandName> = Commands[K] extends (db: Db, ctx: CommandContext, ...args: infer A) => unknown ? A : never;
export type CommandResult<K extends CommandName> = ReturnType<Commands[K]>;

/** Runs a command by name; the single entry point both data modes use. */
export function runCommand<K extends CommandName>(name: K, db: Db, ctx: CommandContext, args: CommandArgs<K>): CommandResult<K> {
  const fn = commands[name] as unknown as (db: Db, ctx: CommandContext, ...a: CommandArgs<K>) => CommandResult<K>;
  return fn(db, ctx, ...args);
}
