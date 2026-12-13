// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

type SetAll = (
  cookies: { name: string; value: string; options: object }[],
  headers: Record<string, string>,
) => void;

const state: { claims: object | null; refresh: boolean } = { claims: null, refresh: false };
const calls: string[] = [];

vi.mock("@supabase/ssr", () => ({
  createServerClient: (_url: string, _key: string, opts: { cookies: { setAll: SetAll } }) => ({
    auth: {
      getClaims: async () => {
        calls.push("getClaims");
        if (state.refresh) {
          opts.cookies.setAll([{ name: "sb-auth", value: "fresh", options: { path: "/" } }], {
            "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
          });
        }
        return { data: state.claims ? { claims: state.claims } : null, error: null };
      },
    },
  }),
}));

import { updateSession } from "@/lib/supabase/proxy";

function request(path: string) {
  return new NextRequest(new URL(path, "http://localhost:3000"));
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  state.claims = null;
  state.refresh = false;
  calls.length = 0;
});

describe("updateSession", () => {
  it("calls getClaims on every request", async () => {
    await updateSession(request("/login"));
    expect(calls).toEqual(["getClaims"]);
  });

  it("redirects a logged-out visitor from /contacts to /login", async () => {
    const res = await updateSession(request("/contacts"));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/login");
  });

  it("redirects a logged-in user from /signup to /deals", async () => {
    state.claims = { sub: "user-1" };
    const res = await updateSession(request("/signup"));
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/deals");
  });

  it("passes a logged-in user through with refreshed cookies and cache headers", async () => {
    state.claims = { sub: "user-1" };
    state.refresh = true;
    const res = await updateSession(request("/contacts"));
    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.get("sb-auth")?.value).toBe("fresh");
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  it("keeps refreshed cookies and cache headers on a redirect", async () => {
    state.claims = { sub: "user-1" };
    state.refresh = true;
    const res = await updateSession(request("/login"));
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/deals");
    expect(res.cookies.get("sb-auth")?.value).toBe("fresh");
    expect(res.headers.get("cache-control")).toContain("no-store");
  });
});
