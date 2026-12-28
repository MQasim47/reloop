import "server-only";
import type { Db } from "@/lib/data/db";
import { fromRows, TABLES } from "@/lib/data/supabase/mapping";
import type { AccountRole } from "@/lib/domain/types";
import type { ActorProfile } from "./policy";
import { adminClient, PHOTO_BUCKET, sessionClient } from "./supabase";
import { loadTables } from "./supabase-store";

export interface AuthUser {
  id: string;
  email: string;
}

/** The signed-in user, verified with Supabase Auth (not just decoded from the cookie). */
export async function currentAuthUser(): Promise<AuthUser | null> {
  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
}

/** The signed-in user's role and status, read from the database (the source of truth, not the JWT). */
export async function currentActor(): Promise<(ActorProfile & { email: string }) | null> {
  const user = await currentAuthUser();
  if (!user) return null;
  const { data, error } = await adminClient().from("profiles").select("id, role, status").eq("id", user.id).maybeSingle();
  // A database problem must not look like "no profile yet".
  if (error) throw new Error(`load profile: ${error.message}`);
  if (!data) return null;
  return { id: data.id as string, role: data.role as AccountRole, status: data.status as ActorProfile["status"], email: user.email };
}

export type Snapshot =
  | { status: "signed_out"; db: Db }
  | { status: "needs_profile"; email: string; db: Db }
  | { status: "partner"; db: Db }
  | { status: "ready"; userId: string; db: Db };

const SIGNED_URL_SECONDS = 60 * 60;

/** Replaces storage paths on pickups with short-lived signed URLs (the bucket is private). */
async function signPhotos(db: Db): Promise<void> {
  const paths = [...new Set(db.pickups.flatMap((p) => [p.photo, p.scalePhoto]).filter((x): x is string => !!x && !x.startsWith("data:")))];
  if (paths.length === 0) return;
  const { data } = await adminClient().storage.from(PHOTO_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
  const url = new Map((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl]));
  for (const p of db.pickups) {
    if (p.photo) p.photo = url.get(p.photo) ?? undefined;
    if (p.scalePhoto) p.scalePhoto = url.get(p.scalePhoto) ?? undefined;
    if (!p.photo) delete p.photo;
    if (!p.scalePhoto) delete p.scalePhoto;
  }
}

/**
 * Everything the signed-in user may see, read with their own session so row-level
 * security decides. The browser keeps this as its read model and re-fetches it after
 * every command and on realtime changes.
 */
export async function loadSnapshot(): Promise<Snapshot> {
  const empty = fromRows({});
  const user = await currentAuthUser();
  if (!user) return { status: "signed_out", db: empty };
  const { data: profile, error } = await adminClient().from("profiles").select("role, status").eq("id", user.id).maybeSingle();
  if (error) throw new Error(`load profile: ${error.message}`);
  if (!profile) return { status: "needs_profile", email: user.email, db: empty };
  // The auth ban stops new sessions; this stops the current token from loading data until it expires.
  if (profile.status !== "active") return { status: "signed_out", db: empty };
  if (profile.role === "partner") return { status: "partner", db: empty };

  const supabase = await sessionClient();
  const rows = await loadTables(supabase, TABLES.filter((t) => t !== "partner_inquiries" || profile.role === "admin"));
  const db = fromRows(rows);
  await signPhotos(db);
  return { status: "ready", userId: user.id, db };
}
