"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PublicConfig } from "@/lib/mode";
import { createAccountAction } from "@/lib/server/auth-actions";
import { createUploadAction, executeAction, loadSnapshotAction } from "@/lib/server/actions";
import type { CommandArgs, CommandName, CommandResult } from "../commands";
import { liveStore } from "../live-store";
import { RepoError, type Repository } from "../repository";

/**
 * Live-mode repository (Supabase). Same interface as `LocalRepository`, so no screen changes.
 * Every write is a server action that runs the shared domain command on the server; after it
 * commits, the read snapshot is refreshed so the UI shows the result straight away. Realtime
 * change events refresh it too, so other people's actions appear without a reload.
 */

let browser: SupabaseClient | null = null;

/** The browser Supabase client (publishable key + the user's session cookies). Realtime and uploads only. */
export function browserSupabase(config: PublicConfig): SupabaseClient {
  browser ??= createBrowserClient(config.supabaseUrl, config.supabaseKey);
  return browser;
}

let inflight: Promise<void> | null = null;
let again = false;

/** Re-reads the snapshot. Concurrent calls coalesce into at most one extra fetch. */
export function refreshSnapshot(): Promise<void> {
  if (inflight) {
    again = true;
    return inflight;
  }
  inflight = (async () => {
    do {
      again = false;
      const res = await loadSnapshotAction().catch(() => ({ ok: false as const, code: "server_error" }));
      if (!res.ok) {
        liveStore.setState((s) => ({ status: s.db ? s.status : "error", error: res.code, hydrated: s.hydrated }));
        continue;
      }
      const snap = res.snapshot;
      liveStore.setState({
        db: snap.db,
        hydrated: true,
        userId: snap.status === "ready" ? snap.userId : null,
        status: snap.status,
        error: null,
        loadedAt: Date.now(),
      });
    } while (again);
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

/**
 * Subscribes to changes on pickups, batches and notifications. Supabase Realtime applies the
 * same RLS policies, so a household only hears about its own pickups. Each event schedules
 * one debounced snapshot refresh. Signed-out visitors don't subscribe.
 */
export function startRealtime(config: PublicConfig): () => void {
  const supabase = browserSupabase(config);
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let channel: ReturnType<SupabaseClient["channel"]> | null = null;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => void refreshSnapshot(), 250);
  };

  void (async () => {
    const { data } = await supabase.auth.getSession();
    if (stopped || !data.session) return;
    // The token must be set before subscribing, or RLS evaluates as an anonymous visitor.
    await supabase.realtime.setAuth();
    if (stopped) return;
    channel = supabase.channel("reloop-live");
    for (const table of ["pickups", "batches", "notifications"]) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, schedule);
    }
    channel.subscribe();
    window.addEventListener("focus", schedule);
  })();

  return () => {
    stopped = true;
    clearTimeout(timer);
    window.removeEventListener("focus", schedule);
    if (channel) void supabase.removeChannel(channel);
  };
}

async function call<K extends CommandName>(name: K, ...args: CommandArgs<K>): Promise<CommandResult<K>> {
  const res = await executeAction(name, args as unknown[]).catch(() => ({ ok: false as const, code: "server_error" as string, params: undefined }));
  if (!res.ok) throw new RepoError(res.code, res.params ?? {});
  await refreshSnapshot();
  return res.data as CommandResult<K>;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [head, body] = dataUrl.split(",");
  const type = /data:([^;]+)/.exec(head)?.[1] ?? "image/jpeg";
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type });
}

/** Uploads a photo (data URL from the camera input) to private storage; returns its path. */
async function uploadPhoto(config: PublicConfig, kind: "pickup" | "scale", photo: string | undefined): Promise<string | undefined> {
  if (!photo) return undefined;
  if (!photo.startsWith("data:")) throw new RepoError("upload_failed");
  const blob = dataUrlToBlob(photo);
  const ticket = await createUploadAction(kind, blob.type);
  if (!ticket.ok) throw new RepoError(ticket.code);
  const { error } = await browserSupabase(config).storage.from("pickup-photos").uploadToSignedUrl(ticket.path, ticket.token, blob, { contentType: blob.type });
  if (error) throw new RepoError("upload_failed");
  return ticket.path;
}

const liveOnly = () => Promise.reject(new RepoError("live_only"));

export function createSupabaseRepository(config: PublicConfig): Repository {
  return {
    auth: {
      // Live sign-in is email-based (see the sign-in page); phone codes and demo accounts are demo-only.
      signInWithPhone: liveOnly,
      demoUser: liveOnly,
    },
    pickups: {
      book: async (input) => call("pickups.book", { ...input, photo: await uploadPhoto(config, "pickup", input.photo) }),
      cancel: (pickupId, actor, reason) => call("pickups.cancel", pickupId, actor, reason),
      accept: (pickupId, collectorId) => call("pickups.accept", pickupId, collectorId),
      decline: (pickupId, collectorId) => call("pickups.decline", pickupId, collectorId),
      recordWeights: async (pickupId, collectorId, weights, scalePhoto) =>
        call("pickups.recordWeights", pickupId, collectorId, weights, await uploadPhoto(config, "scale", scalePhoto)),
      confirm: (pickupId, householdId) => call("pickups.confirm", pickupId, householdId),
      dispute: (pickupId, householdId, reason, details) => call("pickups.dispute", pickupId, householdId, reason, details),
      collectPoints: (pickupId, householdId) => call("pickups.collectPoints", pickupId, householdId),
    },
    batches: {
      create: (collectorId, category, recyclerId) => call("batches.create", collectorId, category, recyclerId),
      findIncomingByCode: (code, recyclerUserId) => call("batches.findIncomingByCode", code, recyclerUserId),
      receive: (batchId, recyclerUserId, receivedKg) => call("batches.receive", batchId, recyclerUserId, receivedKg),
      resolveFlag: (batchId, adminId, note) => call("batches.resolveFlag", batchId, adminId, note),
    },
    admin: {
      resolveDispute: (disputeId, adminId, outcome, note, adjusted) => call("admin.resolveDispute", disputeId, adminId, outcome, note, adjusted),
      verifyCollector: (userId, decision) => call("admin.verifyCollector", userId, decision),
      verifyRecycler: (recyclerId, decision) => call("admin.verifyRecycler", recyclerId, decision),
      setUserStatus: (userId, status) => call("admin.setUserStatus", userId, status),
      updateRate: (category, patch) => call("admin.updateRate", category, patch),
      saveCoupon: (coupon) => call("admin.saveCoupon", coupon),
      setCouponActive: (couponId, active) => call("admin.setCouponActive", couponId, active),
      addBusiness: (business) => call("admin.addBusiness", business),
      markInquiryHandled: (inquiryId, handled) => call("admin.markInquiryHandled", inquiryId, handled),
      async createAccount(input) {
        const res = await createAccountAction(input);
        if (!res.ok) throw new RepoError(res.code);
        await refreshSnapshot();
      },
    },
    account: {
      updateProfile: (userId, patch) => call("account.updateProfile", userId, patch),
      saveAddress: (userId, address) => call("account.saveAddress", userId, address),
      removeAddress: (userId, addressId) => call("account.removeAddress", userId, addressId),
      setCollectorOnline: (userId, online) => call("account.setCollectorOnline", userId, online),
    },
    rewards: {
      redeem: (userId, couponId) => call("rewards.redeem", userId, couponId),
      markUsed: (redemptionId, userId) => call("rewards.markUsed", redemptionId, userId),
    },
    notifications: {
      markRead: (notificationId) => call("notifications.markRead", notificationId),
      markAllRead: (userId) => call("notifications.markAllRead", userId),
    },
    public: {
      submitInquiry: (input) => call("public.submitInquiry", input),
    },
    demo: {
      reset: liveOnly,
    },
  };
}
