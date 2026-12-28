"use client";

import { WELCOME_BONUS_POINTS } from "@/lib/domain/rates";
import type { Role } from "@/lib/domain/types";
import { DEMO_OTP } from "@/lib/config";
import { runCommand, type CommandArgs, type CommandContext, type CommandName, type CommandResult } from "./commands";
import { DEMO_USERS } from "./db";
import { RepoError, type Repository } from "./repository";
import { createSeed } from "./seed";
import { getDb, mutate, useDbStore } from "./store";

/**
 * Demo-mode repository: runs the shared commands (`commands.ts`) against the
 * browser's localStorage database, with a short artificial latency.
 */

const LATENCY_MS = 180;
const wait = () => new Promise((r) => setTimeout(r, LATENCY_MS));
const now = () => new Date().toISOString();
const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
const ctx: CommandContext = { now, uid };

async function run<K extends CommandName>(name: K, ...args: CommandArgs<K>): Promise<CommandResult<K>> {
  await wait();
  return mutate((db) => runCommand(name, db, ctx, args));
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
      book: (input) => run("pickups.book", input),
      cancel: (pickupId, actor, reason) => run("pickups.cancel", pickupId, actor, reason),
      accept: (pickupId, collectorId) => run("pickups.accept", pickupId, collectorId),
      decline: (pickupId, collectorId) => run("pickups.decline", pickupId, collectorId),
      recordWeights: (pickupId, collectorId, weights, scalePhoto) => run("pickups.recordWeights", pickupId, collectorId, weights, scalePhoto),
      confirm: (pickupId, householdId) => run("pickups.confirm", pickupId, householdId),
      dispute: (pickupId, householdId, reason, details) => run("pickups.dispute", pickupId, householdId, reason, details),
      collectPoints: (pickupId, householdId) => run("pickups.collectPoints", pickupId, householdId),
    },

    batches: {
      create: (collectorId, category, recyclerId) => run("batches.create", collectorId, category, recyclerId),
      async findIncomingByCode(code, recyclerUserId) {
        await wait();
        return runCommand("batches.findIncomingByCode", getDb(), ctx, [code, recyclerUserId]);
      },
      receive: (batchId, recyclerUserId, receivedKg) => run("batches.receive", batchId, recyclerUserId, receivedKg),
      resolveFlag: (batchId, adminId, note) => run("batches.resolveFlag", batchId, adminId, note),
    },

    admin: {
      resolveDispute: (disputeId, adminId, outcome, note, adjusted) => run("admin.resolveDispute", disputeId, adminId, outcome, note, adjusted),
      verifyCollector: (userId, decision) => run("admin.verifyCollector", userId, decision),
      verifyRecycler: (recyclerId, decision) => run("admin.verifyRecycler", recyclerId, decision),
      setUserStatus: (userId, status) => run("admin.setUserStatus", userId, status),
      updateRate: (category, patch) => run("admin.updateRate", category, patch),
      saveCoupon: (coupon) => run("admin.saveCoupon", coupon),
      setCouponActive: (couponId, active) => run("admin.setCouponActive", couponId, active),
      addBusiness: (business) => run("admin.addBusiness", business),
      markInquiryHandled: (inquiryId, handled) => run("admin.markInquiryHandled", inquiryId, handled),
      async createAccount() {
        throw new RepoError("live_only");
      },
    },

    account: {
      updateProfile: (userId, patch) => run("account.updateProfile", userId, patch),
      saveAddress: (userId, address) => run("account.saveAddress", userId, address),
      removeAddress: (userId, addressId) => run("account.removeAddress", userId, addressId),
      setCollectorOnline: (userId, online) => run("account.setCollectorOnline", userId, online),
    },

    rewards: {
      redeem: (userId, couponId) => run("rewards.redeem", userId, couponId),
      markUsed: (redemptionId, userId) => run("rewards.markUsed", redemptionId, userId),
    },

    notifications: {
      async markRead(notificationId) {
        mutate((db) => runCommand("notifications.markRead", db, ctx, [notificationId]));
      },
      async markAllRead(userId) {
        mutate((db) => runCommand("notifications.markAllRead", db, ctx, [userId]));
      },
    },

    public: {
      submitInquiry: (input) => run("public.submitInquiry", input),
    },

    demo: {
      async reset() {
        await wait();
        useDbStore.getState().setDb(createSeed(new Date()));
      },
    },
  };
}
