"use server";

import type { AuthError } from "@supabase/supabase-js";
import { isLive } from "@/lib/mode";
import { createAccountSchema, emailSchema, firstErrorCode, passwordSchema, profileSchema, registerInputFor, type ProfileInput } from "./accounts";
import { executeTrusted } from "./runner";
import { currentActor, currentAuthUser } from "./session";
import { adminClient, sessionClient } from "./supabase";
import { SupabaseStore } from "./supabase-store";

/**
 * Live-mode authentication: email one-time code (6 digits), optional password, profile
 * completion for new accounts, and accounts that only an admin can create.
 * Every action returns `{ ok, code? }`; codes are keys of `errors.*` in the dictionaries.
 */

type Result<T = object> = ({ ok: true } & T) | { ok: false; code: string };
const notLive = { ok: false as const, code: "live_only" };

function authCode(error: AuthError, fallback: string): string {
  if (error.status === 429 || /rate/i.test(error.code ?? "")) return "rate_limited";
  if (error.code === "invalid_credentials") return "credentials";
  if (error.code === "otp_expired" || error.code === "otp_disabled") return "otp_email";
  if (error.code === "email_exists" || error.code === "user_already_exists") return "email_taken";
  if (error.code === "weak_password") return "password_short";
  if (error.code === "user_banned") return "suspended";
  return fallback;
}

/**
 * Makes the role in the session token match the database. They can differ if sign-up was
 * interrupted or the account was promoted; the proxy would then bounce the user around.
 */
async function syncRole(actor: { id: string; role: string }): Promise<void> {
  const supabase = await sessionClient();
  const { data } = await supabase.auth.getClaims();
  if ((data?.claims.app_metadata as { role?: string } | undefined)?.role === actor.role) return;
  const { error } = await adminClient().auth.admin.updateUserById(actor.id, { app_metadata: { role: actor.role } });
  if (error) throw error;
  const refreshed = await supabase.auth.refreshSession();
  if (refreshed.error) throw refreshed.error;
}

/** Where a signed-in user goes next: their app, or the profile step if they have no profile yet. */
async function nextStep(): Promise<Result<{ next: string }>> {
  const actor = await currentActor();
  if (!actor) return { ok: true, next: "profile" };
  if (actor.status !== "active") return { ok: false, code: "suspended" };
  await syncRole(actor);
  return { ok: true, next: actor.role === "partner" ? "partner" : `/${actor.role}` };
}

/** Emails a 6-digit code. Creates the auth user on first use; the profile comes after. */
export async function sendEmailCode(email: string): Promise<Result> {
  if (!isLive()) return notLive;
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { ok: false, code: "email" };
  const supabase = await sessionClient();
  const { error } = await supabase.auth.signInWithOtp({ email: parsed.data, options: { shouldCreateUser: true } });
  return error ? { ok: false, code: authCode(error, "server_error") } : { ok: true };
}

export async function verifyEmailCode(email: string, code: string): Promise<Result<{ next: string }>> {
  if (!isLive()) return notLive;
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success || !/^\d{6}$/.test(code)) return { ok: false, code: "otp_email" };
  const supabase = await sessionClient();
  const { error } = await supabase.auth.verifyOtp({ email: parsed.data, token: code, type: "email" });
  if (error) return { ok: false, code: authCode(error, "otp_email") };
  return nextStep();
}

export async function signInWithPassword(email: string, password: string): Promise<Result<{ next: string }>> {
  if (!isLive()) return notLive;
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success || !password) return { ok: false, code: "credentials" };
  const supabase = await sessionClient();
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data, password });
  if (error) return { ok: false, code: authCode(error, "credentials") };
  return nextStep();
}

/** The signed-in user's state for the sign-in page: signed out, needs a profile, or ready. */
export async function authStatus(): Promise<{ signedIn: boolean; email: string; next: string | null }> {
  if (!isLive()) return { signedIn: false, email: "", next: null };
  const user = await currentAuthUser();
  if (!user) return { signedIn: false, email: "", next: null };
  const step = await nextStep();
  return { signedIn: true, email: user.email, next: step.ok ? step.next : null };
}

/**
 * Creates the profile of a newly signed-in user (household, or collector pending verification),
 * puts the role into the account's app metadata (read by the proxy), and optionally sets a password.
 */
export async function completeProfile(input: ProfileInput): Promise<Result<{ next: string }>> {
  if (!isLive()) return notLive;
  const user = await currentAuthUser();
  if (!user) return { ok: false, code: "unauthenticated" };
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: firstErrorCode(parsed.error) };

  const supabase = await sessionClient();
  // Password first: if it is refused, nothing has been created and the form can be sent again.
  if (parsed.data.password) {
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    // same_password: a retry after an interrupted attempt already set it.
    if (error && error.code !== "same_password") return { ok: false, code: authCode(error, "server_error") };
  }

  const store = new SupabaseStore(adminClient());
  const created = await executeTrusted(store, "account.register", [registerInputFor(user.id, parsed.data)], null);
  if (!created.ok) return created;
  await store.apply([{ table: "profiles", op: "update", row: { id: user.id, email: user.email } }], { actor: user.id, action: "account.email", args: null, entities: [] });

  // Puts the role into the token; if this fails, the next sign-in repeats it.
  return nextStep();
}

/** Sets or changes the signed-in user's password (for email + password sign-in). */
export async function setPassword(password: string): Promise<Result> {
  if (!isLive()) return notLive;
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return { ok: false, code: "password_short" };
  const supabase = await sessionClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  return error ? { ok: false, code: authCode(error, "server_error") } : { ok: true };
}

/** Admin only: creates a recycler, partner or admin account. They sign in by email code. */
export async function createAccountAction(input: unknown): Promise<Result> {
  if (!isLive()) return notLive;
  const actor = await currentActor();
  if (!actor) return { ok: false, code: "unauthenticated" };
  if (actor.role !== "admin" || actor.status !== "active") return { ok: false, code: "forbidden" };
  const parsed = createAccountSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: firstErrorCode(parsed.error) };
  const a = parsed.data;
  if (a.role === "recycler" && !a.recycler) return { ok: false, code: "invalid_input" };

  const admin = adminClient();
  const { data, error } = await admin.auth.admin.createUser({ email: a.email, email_confirm: true, app_metadata: { role: a.role } });
  if (error || !data.user) return { ok: false, code: error ? authCode(error, "server_error") : "server_error" };
  const id = data.user.id;
  const store = new SupabaseStore(admin);

  try {
    if (a.role === "partner") {
      // Partners have no app yet, so they are not part of the domain model: write the profile directly.
      await store.apply([{ table: "profiles", op: "insert", row: { id, role: "partner", name: a.name, phone: a.phone, area: a.area, email: a.email, status: "active" } }], {
        actor: actor.id,
        action: "admin.createAccount",
        args: { role: a.role, email: a.email },
        entities: [{ table: "profiles", key: id }],
      });
    } else {
      const created = await executeTrusted(
        store,
        "account.register",
        [{ id, role: a.role, name: a.name, phone: a.phone, area: a.area, ...(a.recycler ? { recycler: { ...a.recycler, verified: true } } : {}) }],
        actor,
      );
      if (!created.ok) throw new Error(created.code);
      await store.apply([{ table: "profiles", op: "update", row: { id, email: a.email } }], { actor: actor.id, action: "admin.createAccount", args: { role: a.role, email: a.email }, entities: [{ table: "profiles", key: id }] });
    }
    return { ok: true };
  } catch (e) {
    // Roll back the auth user so the email can be used again.
    await admin.auth.admin.deleteUser(id);
    console.error("[reloop] createAccount failed", e);
    return { ok: false, code: "server_error" };
  }
}
