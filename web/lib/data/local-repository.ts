"use client";

import { checkMismatch, groupBatchable, isFullyBatched, isFullyDelivered, makeBatchCode, normaliseBatchCode } from "@/lib/domain/batch";
import { applyWeighing, pickupTotals, validateBookingItems, validateWeight, canAcceptMore } from "@/lib/domain/pickup";
import { canRedeem, makeVoucherCode, pointsForItems } from "@/lib/domain/points";
import { validateRate, WELCOME_BONUS_POINTS } from "@/lib/domain/rates";
import { transition } from "@/lib/domain/status";
import type { AppNotification, Pickup, Role } from "@/lib/domain/types";
import { DEMO_OTP } from "@/lib/config";
import { DEMO_USERS, type Db } from "./db";
import { RepoError, type Repository } from "./repository";
import { createSeed } from "./seed";
import { getDb, mutate, useDbStore } from "./store";

const LATENCY_MS = 180;
const wait = () => new Promise((r) => setTimeout(r, LATENCY_MS));
const now = () => new Date().toISOString();
const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;

function findPickup(db: Db, id: string): Pickup {
  const p = db.pickups.find((x) => x.id === id);
  if (!p) throw new RepoError("pickup_not_found");
  return p;
}

function replacePickup(db: Db, next: Pickup) {
  db.pickups = db.pickups.map((p) => (p.id === next.id ? next : p));
}

function notify(db: Db, userId: string, kind: AppNotification["kind"], params: AppNotification["params"], href?: string) {
  db.notifications.unshift({ id: uid("n"), userId, kind, params, at: now(), read: false, ...(href ? { href } : {}) });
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
function announcePoints(db: Db, p: Pickup) {
  if (p.status !== "DELIVERED") return;
  const href = `/household/pickups/${p.id}`;
  if (pointsHeld(db, p)) notify(db, p.householdId, "points_held", { code: p.code }, href);
  else notify(db, p.householdId, "points_ready", { code: p.code, points: pointsForItems(p.items, db.rates) }, href);
}

export function createLocalRepository(): Repository {
  return {
    auth: {
      async signInWithPhone(phone, otp) {
        await wait();
        if (otp !== DEMO_OTP) throw new RepoError("otp");
        const digits = phone.replace(/\D/g, "").replace(/^92/, "0");
        const existing = getDb().users.find((u) => u.phone.replace(/\D/g, "").replace(/^92/, "0") === digits);
        if (existing) return existing;
        return mutate((db) => {
          const id = uid("u-h");
          const createdAt = now();
          const user = {
            id,
            role: "household" as Role,
            name: "New member",
            phone: `+92 ${digits.slice(1, 4)} ${digits.slice(4)}`,
            area: "Housing Society",
            kind: "home" as const,
            createdAt,
            status: "active" as const,
            addresses: [],
          };
          db.users.push(user);
          db.rewards.push({ id: uid("t"), userId: id, type: "bonus", points: WELCOME_BONUS_POINTS, at: createdAt });
          return user;
        });
      },
      async demoUser(role) {
        const user = getDb().users.find((u) => u.id === DEMO_USERS[role]);
        if (!user) throw new RepoError("user_not_found");
        return user;
      },
    },

    pickups: {
      async book(input) {
        await wait();
        const err = validateBookingItems(input.items);
        if (err) throw new RepoError(err);
        return mutate((db) => {
          const at = now();
          const pickup: Pickup = {
            id: uid("p"),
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
            if (c.verification === "verified" && c.online) notify(db, c.userId, "pickup_requested", { area: input.address.area }, "/collector");
          }
          return pickup;
        });
      },

      async cancel(pickupId, actor, reason) {
        await wait();
        return mutate((db) => {
          const p = findPickup(db, pickupId);
          if (actor.role === "household" && p.householdId !== actor.id) throw new RepoError("forbidden");
          if (actor.role === "collector" && p.collectorId !== actor.id) throw new RepoError("forbidden");
          const next = transition(p, "CANCELLED", actor, now(), reason);
          replacePickup(db, next);
          const other = actor.role === "household" ? p.collectorId : p.householdId;
          if (other) notify(db, other, "pickup_cancelled", { code: p.code }, actor.role === "household" ? "/collector" : `/household/pickups/${p.id}`);
          return next;
        });
      },

      async accept(pickupId, collectorId) {
        await wait();
        return mutate((db) => {
          const c = db.collectors.find((x) => x.userId === collectorId);
          if (!c || c.verification !== "verified") throw new RepoError("not_verified");
          const p = findPickup(db, pickupId);
          if (p.status !== "REQUESTED") throw new RepoError("already_taken");
          const active = db.pickups.filter((x) => x.collectorId === collectorId && x.status === "ACCEPTED").length;
          if (!canAcceptMore(active)) throw new RepoError("active_limit");
          const next = { ...transition(p, "ACCEPTED", { id: collectorId, role: "collector" }, now()), collectorId };
          replacePickup(db, next);
          notify(db, p.householdId, "pickup_accepted", { collector: userName(db, collectorId), code: p.code }, `/household/pickups/${p.id}`);
          return next;
        });
      },

      async decline(pickupId, collectorId) {
        await wait();
        mutate((db) => {
          const p = findPickup(db, pickupId);
          if (!p.declinedBy.includes(collectorId)) p.declinedBy.push(collectorId);
        });
      },

      async recordWeights(pickupId, collectorId, weights) {
        await wait();
        for (const w of weights) {
          if (validateWeight(w.actualKg)) throw new RepoError("weight");
          if (!(w.ratePkr >= 0)) throw new RepoError("rate");
        }
        return mutate((db) => {
          const p = findPickup(db, pickupId);
          if (p.collectorId !== collectorId) throw new RepoError("forbidden");
          const items = applyWeighing(p.items, weights);
          const totals = pickupTotals(items);
          const next: Pickup = {
            ...transition(p, "COLLECTED", { id: collectorId, role: "collector" }, now()),
            items,
            cashPaidPkr: totals.cashPkr,
          };
          replacePickup(db, next);
          notify(db, p.householdId, "pickup_collected", { collector: userName(db, collectorId), kg: totals.actualKg, code: p.code }, `/household/pickups/${p.id}`);
          return next;
        });
      },

      async confirm(pickupId, householdId) {
        await wait();
        return mutate((db) => {
          const p = findPickup(db, pickupId);
          if (p.householdId !== householdId) throw new RepoError("forbidden");
          const next = transition(p, "CONFIRMED", { id: householdId, role: "household" }, now());
          replacePickup(db, next);
          if (p.collectorId) notify(db, p.collectorId, "pickup_confirmed", { household: userName(db, householdId), code: p.code }, "/collector/batches");
          return next;
        });
      },

      async dispute(pickupId, householdId, reason, details) {
        await wait();
        return mutate((db) => {
          const p = findPickup(db, pickupId);
          if (p.householdId !== householdId) throw new RepoError("forbidden");
          const dispute = { id: uid("d"), pickupId, raisedBy: householdId, reason, details, at: now(), status: "open" as const };
          const next = { ...transition(p, "DISPUTED", { id: householdId, role: "household" }, dispute.at, reason), disputeId: dispute.id };
          replacePickup(db, next);
          db.disputes.unshift(dispute);
          if (p.collectorId) notify(db, p.collectorId, "pickup_disputed", { code: p.code }, "/collector/active");
          for (const a of admins(db)) notify(db, a, "pickup_disputed", { code: p.code }, "/admin/disputes");
          return dispute;
        });
      },

      async collectPoints(pickupId, householdId) {
        await wait();
        return mutate((db) => {
          const p = findPickup(db, pickupId);
          if (p.householdId !== householdId) throw new RepoError("forbidden");
          if (pointsHeld(db, p)) throw new RepoError("points_held");
          const points = pointsForItems(p.items, db.rates);
          const at = now();
          const next = { ...transition(p, "REWARDED", { id: householdId, role: "household" }, at), pointsAwarded: points };
          replacePickup(db, next);
          db.rewards.unshift({ id: uid("t"), userId: householdId, type: "earn", points, pickupId, at });
          return points;
        });
      },
    },

    batches: {
      async create(collectorId, category, recyclerId) {
        await wait();
        return mutate((db) => {
          const recycler = db.recyclers.find((r) => r.id === recyclerId);
          if (!recycler || recycler.verification !== "verified" || !recycler.materials.includes(category)) throw new RepoError("recycler_invalid");
          const group = groupBatchable(db.pickups, db.batches, collectorId).find((g) => g.category === category);
          if (!group || group.items.length === 0) throw new RepoError("nothing_to_batch");
          const used = new Set(db.batches.map((b) => b.code));
          let code = makeBatchCode();
          while (used.has(code)) code = makeBatchCode();
          const at = now();
          const batch = {
            id: uid("b"),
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
            const next = isFullyBatched(withBatch, db.batches)
              ? transition(withBatch, "IN_BATCH", { id: collectorId, role: "collector" }, at)
              : withBatch;
            replacePickup(db, next);
          }
          notify(db, recycler.userId, "batch_incoming", { batch: code, kg: group.totalKg, material: category }, "/recycler");
          return batch;
        });
      },

      async findIncomingByCode(code, recyclerUserId) {
        await wait();
        const db = getDb();
        const clean = normaliseBatchCode(code);
        const recycler = db.recyclers.find((r) => r.userId === recyclerUserId);
        const batch = db.batches.find((b) => b.code === clean && b.recyclerId === recycler?.id);
        if (!batch) throw new RepoError("batchCodeNotFound", { code: clean });
        if (batch.status !== "IN_TRANSIT") throw new RepoError("batchAlreadyReceived", { code: clean });
        return batch;
      },

      async receive(batchId, recyclerUserId, receivedKg) {
        await wait();
        return mutate((db) => {
          const batch = db.batches.find((b) => b.id === batchId);
          const recycler = db.recyclers.find((r) => r.userId === recyclerUserId);
          if (!batch || !recycler || batch.recyclerId !== recycler.id) throw new RepoError("batchCodeNotFound", { code: batch?.code ?? "" });
          if (batch.status !== "IN_TRANSIT") throw new RepoError("batchAlreadyReceived", { code: batch.code });
          const { variance, flagged } = checkMismatch(batch.totalKg, receivedKg);
          const at = now();
          Object.assign(batch, { status: flagged ? "FLAGGED" : "RECEIVED", receivedAt: at, receivedKg, variance });
          for (const item of batch.items) {
            const p = findPickup(db, item.pickupId);
            const withDelivery = { ...p, deliveredCategories: [...new Set([...p.deliveredCategories, batch.category])] };
            let next = withDelivery;
            if (isFullyDelivered(withDelivery) && withDelivery.status === "IN_BATCH") {
              next = transition(withDelivery, "DELIVERED", { id: recyclerUserId, role: "recycler" }, at);
              notify(db, p.householdId, "pickup_delivered", { code: p.code }, `/household/pickups/${p.id}`);
            }
            replacePickup(db, next);
            announcePoints(db, next);
          }
          notify(db, batch.collectorId, flagged ? "batch_flagged" : "batch_received", { batch: batch.code, kg: receivedKg, variance: `${(variance * 100).toFixed(1)}%` }, `/collector/batches/${batch.id}`);
          if (flagged) for (const a of admins(db)) notify(db, a, "batch_flagged", { batch: batch.code, variance: `${(variance * 100).toFixed(1)}%` }, "/admin/disputes");
          return { batch: { ...batch }, variance, flagged };
        });
      },

      async resolveFlag(batchId, adminId, note) {
        await wait();
        return mutate((db) => {
          const batch = db.batches.find((b) => b.id === batchId);
          if (!batch || batch.status !== "FLAGGED") throw new RepoError("not_flagged");
          batch.status = "RESOLVED";
          batch.resolution = { note, at: now(), by: adminId };
          for (const item of batch.items) {
            const p = findPickup(db, item.pickupId);
            if (p.status === "DELIVERED" && !pointsHeld(db, p)) announcePoints(db, p);
          }
          return { ...batch };
        });
      },
    },

    admin: {
      async resolveDispute(disputeId, adminId, outcome, note, adjusted) {
        await wait();
        return mutate((db) => {
          const d = db.disputes.find((x) => x.id === disputeId);
          if (!d || d.status !== "open") throw new RepoError("dispute_closed");
          const p = findPickup(db, d.pickupId);
          const at = now();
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
          notify(db, p.householdId, "dispute_resolved", { code: p.code }, `/household/pickups/${p.id}`);
          if (p.collectorId) notify(db, p.collectorId, "dispute_resolved", { code: p.code }, "/collector/active");
          return { ...d };
        });
      },

      async verifyCollector(userId, decision) {
        await wait();
        mutate((db) => {
          const c = db.collectors.find((x) => x.userId === userId);
          if (!c) throw new RepoError("not_found");
          c.verification = decision;
          if (decision === "verified") {
            c.verifiedAt = now();
            notify(db, userId, "verification_approved", {}, "/collector");
          }
        });
      },

      async verifyRecycler(recyclerId, decision) {
        await wait();
        mutate((db) => {
          const r = db.recyclers.find((x) => x.id === recyclerId);
          if (!r) throw new RepoError("not_found");
          r.verification = decision;
          if (decision === "verified") {
            r.verifiedAt = now();
            notify(db, r.userId, "verification_approved", {}, "/recycler");
          }
        });
      },

      async setUserStatus(userId, status) {
        await wait();
        mutate((db) => {
          const u = db.users.find((x) => x.id === userId);
          if (!u) throw new RepoError("not_found");
          u.status = status;
        });
      },

      async updateRate(category, patch) {
        await wait();
        const err = validateRate(patch);
        if (err) throw new RepoError(err);
        return mutate((db) => {
          const rate = { category, ...patch, updatedAt: now() };
          db.rates = db.rates.some((r) => r.category === category) ? db.rates.map((r) => (r.category === category ? rate : r)) : [...db.rates, rate];
          return rate;
        });
      },

      async saveCoupon(coupon) {
        await wait();
        return mutate((db) => {
          const saved = { ...coupon, id: coupon.id ?? uid("cp") };
          db.coupons = db.coupons.some((c) => c.id === saved.id) ? db.coupons.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...db.coupons];
          return saved;
        });
      },

      async setCouponActive(couponId, active) {
        await wait();
        mutate((db) => {
          const c = db.coupons.find((x) => x.id === couponId);
          if (c) c.active = active;
        });
      },

      async addBusiness(business) {
        await wait();
        return mutate((db) => {
          const saved = { ...business, id: uid("biz"), joinedAt: now() };
          db.businesses.unshift(saved);
          return saved;
        });
      },

      async markInquiryHandled(inquiryId, handled) {
        await wait();
        mutate((db) => {
          const i = db.inquiries.find((x) => x.id === inquiryId);
          if (i) i.handled = handled;
        });
      },
    },

    account: {
      async updateProfile(userId, patch) {
        await wait();
        return mutate((db) => {
          const u = db.users.find((x) => x.id === userId);
          if (!u) throw new RepoError("not_found");
          Object.assign(u, patch);
          return { ...u };
        });
      },
      async saveAddress(userId, address) {
        await wait();
        return mutate((db) => {
          const u = db.users.find((x) => x.id === userId);
          if (!u) throw new RepoError("not_found");
          const saved = { ...address, id: address.id ?? uid("a") };
          u.addresses = u.addresses.some((a) => a.id === saved.id) ? u.addresses.map((a) => (a.id === saved.id ? saved : a)) : [...u.addresses, saved];
          return saved;
        });
      },
      async removeAddress(userId, addressId) {
        await wait();
        mutate((db) => {
          const u = db.users.find((x) => x.id === userId);
          if (u) u.addresses = u.addresses.filter((a) => a.id !== addressId);
        });
      },
      async setCollectorOnline(userId, online) {
        await wait();
        mutate((db) => {
          const c = db.collectors.find((x) => x.userId === userId);
          if (c) c.online = online;
        });
      },
    },

    rewards: {
      async redeem(userId, couponId) {
        await wait();
        return mutate((db) => {
          const coupon = db.coupons.find((c) => c.id === couponId);
          if (!coupon) throw new RepoError("not_found");
          const balance = db.rewards.filter((t) => t.userId === userId).reduce((s, t) => s + t.points, 0);
          const err = canRedeem(balance, coupon);
          if (err) throw new RepoError(err);
          const at = new Date();
          const used = new Set(db.redemptions.map((r) => r.code));
          let code = makeVoucherCode();
          while (used.has(code)) code = makeVoucherCode();
          const redemption = {
            id: uid("rd"),
            couponId,
            userId,
            code,
            at: at.toISOString(),
            expiresAt: new Date(at.getTime() + coupon.validDays * 86_400_000).toISOString(),
          };
          db.redemptions.unshift(redemption);
          coupon.stock -= 1;
          db.rewards.unshift({ id: uid("t"), userId, type: "redeem", points: -coupon.costPoints, redemptionId: redemption.id, at: redemption.at });
          notify(db, userId, "coupon_redeemed", { title: coupon.title.en, couponId: coupon.id }, "/household/rewards");
          return redemption;
        });
      },
      async markUsed(redemptionId, userId) {
        await wait();
        mutate((db) => {
          const r = db.redemptions.find((x) => x.id === redemptionId && x.userId === userId);
          if (r && !r.usedAt) r.usedAt = now();
        });
      },
    },

    notifications: {
      async markRead(notificationId) {
        mutate((db) => {
          const n = db.notifications.find((x) => x.id === notificationId);
          if (n) n.read = true;
        });
      },
      async markAllRead(userId) {
        mutate((db) => {
          for (const n of db.notifications) if (n.userId === userId) n.read = true;
        });
      },
    },

    public: {
      async submitInquiry(input) {
        await wait();
        return mutate((db) => {
          const saved = { ...input, id: uid("iq"), at: now(), handled: false };
          db.inquiries.unshift(saved);
          return saved;
        });
      },
    },

    demo: {
      async reset() {
        await wait();
        useDbStore.getState().setDb(createSeed(new Date()));
      },
    },
  };
}
