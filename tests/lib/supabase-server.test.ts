// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

type CookieOptions = { getAll: () => unknown; setAll: (c: Cookie[]) => void };
type Cookie = { name: string; value: string; options: object };

const created: { url: string; key: string; cookies: CookieOptions }[] = [];
const cookieStore = {
  getAll: vi.fn(() => [{ name: "sb-auth", value: "token" }]),
  set: vi.fn(),
};

vi.mock("@supabase/ssr", () => ({
  createServerClient: (url: string, key: string, opts: { cookies: CookieOptions }) => {
    created.push({ url, key, cookies: opts.cookies });
    return {};
  },
}));
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));

import { createClient } from "@/lib/supabase/server";

const fresh: Cookie = { name: "sb-auth", value: "fresh", options: { path: "/" } };

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  created.length = 0;
  cookieStore.set.mockReset();
});

describe("createClient (server)", () => {
  it("uses the env URL and publishable key and reads the request cookies", async () => {
    await createClient();
    expect(created).toHaveLength(1);
    expect(created[0].url).toBe("http://127.0.0.1:54321");
    expect(created[0].key).toBe("sb_publishable_test");
    expect(created[0].cookies.getAll()).toEqual([{ name: "sb-auth", value: "token" }]);
  });

  it("writes refreshed session cookies", async () => {
    await createClient();
    created[0].cookies.setAll([fresh]);
    expect(cookieStore.set).toHaveBeenCalledWith("sb-auth", "fresh", { path: "/" });
  });

  it("ignores the error a Server Component throws when setting cookies", async () => {
    cookieStore.set.mockImplementation(() => {
      throw new Error("Cookies can only be modified in a Server Action or Route Handler.");
    });
    await createClient();
    expect(() => created[0].cookies.setAll([fresh])).not.toThrow();
  });

  it("fails clearly when the Supabase env is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    await expect(createClient()).rejects.toThrow();
    expect(created).toHaveLength(0);
  });
});
