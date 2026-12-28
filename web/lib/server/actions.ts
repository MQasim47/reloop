"use server";

import { randomUUID } from "node:crypto";
import { isLive } from "@/lib/mode";
import type { CommandOutcome } from "./runner";
import { execute } from "./runner";
import { currentActor, loadSnapshot, type Snapshot } from "./session";
import { adminClient, PHOTO_BUCKET, sessionClient } from "./supabase";
import { SupabaseStore } from "./supabase-store";

/**
 * Server actions behind `SupabaseRepository` (live mode). They return results rather than
 * throwing, so error codes survive production builds and become translated messages.
 */

const notLive = { ok: false as const, code: "live_only" };

/** Runs one domain command as the signed-in user. See lib/server/runner.ts. */
export async function executeAction(name: string, args: unknown[]): Promise<CommandOutcome> {
  if (!isLive()) return notLive;
  const actor = await currentActor();
  const outcome = await execute(new SupabaseStore(adminClient()), name, args, actor);

  // Side effects outside Postgres, after a successful commit.
  if (outcome.ok && name === "admin.setUserStatus") {
    const [userId, status] = args as [string, "active" | "suspended"];
    // A suspended account cannot refresh its session or sign in again.
    const { error } = await adminClient().auth.admin.updateUserById(userId, { ban_duration: status === "suspended" ? "876000h" : "none" });
    // The profile status already blocks every command and snapshot, so this is not fatal.
    if (error) console.error("[reloop] auth ban update failed", error.message);
  }
  return outcome;
}

/** The signed-in user's read model (RLS-filtered). */
export async function loadSnapshotAction(): Promise<{ ok: true; snapshot: Snapshot } | { ok: false; code: string }> {
  if (!isLive()) return notLive;
  try {
    return { ok: true, snapshot: await loadSnapshot() };
  } catch (e) {
    console.error("[reloop] snapshot failed", e);
    return { ok: false, code: "server_error" };
  }
}

/**
 * A one-time signed URL to upload one photo into the private bucket. The path always starts
 * with the uploader's id; commands accept only paths in the caller's own folder.
 */
export async function createUploadAction(kind: "pickup" | "scale", contentType: string): Promise<{ ok: true; path: string; token: string } | { ok: false; code: string }> {
  if (!isLive()) return notLive;
  const actor = await currentActor();
  if (!actor) return { ok: false, code: "unauthenticated" };
  if (actor.status !== "active") return { ok: false, code: "suspended" };
  if ((kind === "pickup" && actor.role !== "household") || (kind === "scale" && actor.role !== "collector")) return { ok: false, code: "forbidden" };
  const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
  const path = `${actor.id}/${kind}-${randomUUID()}.${ext}`;
  const { data, error } = await adminClient().storage.from(PHOTO_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, code: "upload_failed" };
  return { ok: true, path: data.path, token: data.token };
}

export async function signOutAction(): Promise<void> {
  if (!isLive()) return;
  const supabase = await sessionClient();
  await supabase.auth.signOut();
}
