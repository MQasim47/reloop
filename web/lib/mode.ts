/**
 * Data mode: where the app reads and writes.
 *
 * - `demo`: realistic seed data in the browser's localStorage; no backend. Used for the
 *   recorded demo and by evaluators. One-click demo accounts and "Reset demo data".
 * - `live`: Supabase (Postgres, Auth, Storage, Realtime) through Next.js server code.
 *
 * Asking for `live` without all three Supabase variables falls back to `demo` and
 * shows a small banner, so a half-configured deployment still works.
 *
 * Resolved on the server (it checks the secret key is present without exposing it)
 * and handed to the browser as `PublicConfig`.
 */
export type DataMode = "demo" | "live";

export interface PublicConfig {
  mode: DataMode;
  /** True when `live` was asked for but is not configured, so demo is used instead. */
  fallback: boolean;
  /** Public values the browser needs in live mode (the URL and the publishable key). */
  supabaseUrl: string;
  supabaseKey: string;
}

type Env = Record<string, string | undefined>;

export function resolvePublicConfig(env: Env = process.env): PublicConfig {
  const requested = env.NEXT_PUBLIC_DATA_MODE?.trim().toLowerCase() === "live" ? "live" : "demo";
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const secret = env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  const configured = !!url && !!key && !!secret;
  if (requested === "live" && configured) return { mode: "live", fallback: false, supabaseUrl: url, supabaseKey: key };
  return { mode: "demo", fallback: requested === "live", supabaseUrl: "", supabaseKey: "" };
}

export function isLive(env: Env = process.env): boolean {
  return resolvePublicConfig(env).mode === "live";
}
