/**
 * Makes an existing account an admin (the first admin has to come from somewhere).
 *
 *   npm run db:promote -- you@example.com
 *
 * Sign in once on /sign-in with that email first (the profile step can be skipped).
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (read from .env.local).
 */
import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const email = process.argv[2]?.trim().toLowerCase();
  if (!url || !secret) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in web/.env.local.");
  if (!email) throw new Error("Usage: npm run db:promote -- you@example.com");
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  let user: { id: string; email?: string } | undefined;
  for (let page = 1; !user; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    user = data.users.find((u) => u.email?.toLowerCase() === email);
    if (data.users.length < 1000) break;
  }
  if (!user) throw new Error(`No account for ${email}. Sign in once on /sign-in with it first.`);

  const { data: profile } = await admin.from("profiles").select("id, role").eq("id", user.id).maybeSingle();
  const change = profile
    ? { table: "profiles", op: "update", row: { id: user.id, role: "admin", email } }
    : { table: "profiles", op: "insert", row: { id: user.id, role: "admin", name: email.split("@")[0], phone: "", area: "", email, status: "active" } };
  const { error } = await admin.rpc("reloop_apply", { p_changes: [change], p_audit: { actor: null, action: "admin.promote", args: { email }, entities: [{ table: "profiles", key: user.id }] } });
  if (error) throw new Error(error.message);
  const { error: metaError } = await admin.auth.admin.updateUserById(user.id, { app_metadata: { role: "admin" } });
  if (metaError) throw new Error(metaError.message);
  console.log(`${email} is now an admin${profile ? ` (was ${profile.role})` : ""}. Sign out and in again to load the admin app.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
