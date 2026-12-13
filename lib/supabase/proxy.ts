import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authRedirectTarget } from "@/lib/auth/routes";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

// Refreshes the Supabase session on every request and applies FR-3a redirects.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  let cacheHeaders: Record<string, string> = {};
  const { url, key } = supabaseEnv();

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        cacheHeaders = { ...cacheHeaders, ...headers };
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });

  // Must run right after createServerClient: it refreshes an expired token.
  // getClaims verifies the JWT signature; never trust getSession() on the server.
  const { data } = await supabase.auth.getClaims();

  const target = authRedirectTarget(request.nextUrl.pathname, Boolean(data?.claims?.sub));
  if (!target) return response;

  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = target;
  redirectUrl.search = "";
  const redirect = NextResponse.redirect(redirectUrl);
  // Keep refreshed cookies and no-store headers, otherwise the session goes out of sync.
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  Object.entries(cacheHeaders).forEach(([name, value]) => redirect.headers.set(name, value));
  return redirect;
}
