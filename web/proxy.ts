import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ROLES, type Role } from "@/lib/domain/types";
import { resolvePublicConfig } from "@/lib/mode";

/**
 * Live mode only (Next 16 "proxy", formerly middleware):
 * 1. refreshes the Supabase session cookie on every page request;
 * 2. guards the role apps on the server: signed-out visitors go to sign-in, accounts without a
 *    profile finish it there, and each role is sent to its own app.
 *
 * The role comes from the verified token's app metadata, which only the server can set.
 * This is the first line; server actions re-check the role from the database and RLS limits reads.
 * Demo mode passes everything through (its guard is client-side, as before).
 */
export async function proxy(request: NextRequest) {
  const config = resolvePublicConfig();
  if (config.mode !== "live") return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.supabaseUrl, config.supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
      },
    },
  });

  // Verifies the token's signature (and refreshes it when needed).
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const path = request.nextUrl.pathname;
  const area = ROLES.find((r) => path === `/${r}` || path.startsWith(`/${r}/`));
  if (!area) return response;

  const redirect = (to: string) => {
    const res = NextResponse.redirect(new URL(to, request.url));
    for (const c of response.cookies.getAll()) res.cookies.set(c);
    return res;
  };

  if (!claims) return redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  const role = (claims.app_metadata as { role?: string } | undefined)?.role;
  if (!role || !(ROLES as readonly string[]).includes(role)) return redirect("/sign-in");
  if (role !== area) return redirect(`/${role as Role}`);
  return response;
}

export const config = {
  // Pages only: skip Next internals, static files and images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|opengraph-image|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt|xml)$).*)"],
};
