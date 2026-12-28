import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { resolvePublicConfig } from "@/lib/mode";

/**
 * Supabase clients for server code. Never import this from a client component.
 *
 * - `sessionClient()`: acts as the signed-in user (publishable key + auth cookies), so
 *   row-level security applies. Used for auth and for the read snapshot.
 * - `adminClient()`: the secret key. Bypasses RLS. Used only after the caller has been
 *   authorised, to load working data and commit through public.reloop_apply.
 */

export const PHOTO_BUCKET = "pickup-photos";

function liveConfig() {
  const config = resolvePublicConfig();
  if (config.mode !== "live") throw new Error("Live data mode is not configured");
  return { url: config.supabaseUrl, publishable: config.supabaseKey, secret: process.env.SUPABASE_SERVICE_ROLE_KEY!.trim() };
}

export async function sessionClient(): Promise<SupabaseClient> {
  const { url, publishable } = liveConfig();
  const store = await cookies();
  return createServerClient(url, publishable, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) store.set(name, value, options);
        } catch {
          // Called from a Server Component render, where cookies are read-only. The proxy refreshes the session.
        }
      },
    },
  });
}

let admin: SupabaseClient | null = null;

export function adminClient(): SupabaseClient {
  if (admin) return admin;
  const { url, secret } = liveConfig();
  admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  return admin;
}
