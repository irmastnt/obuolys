import { describe, it, expect, vi, beforeEach } from "vitest";

const auth = {
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
};

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth })),
}));

// Real redirect() throws; the mock does the same so code after it never runs.
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));

import { signIn, signUp, signOut } from "@/app/(auth)/actions";

function form(email: string, password: string) {
  const data = new FormData();
  data.set("email", email);
  data.set("password", password);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("signIn", () => {
  it("returns a validation error and does not call Supabase", async () => {
    const state = await signIn({}, form("ne-pastas", "abcdef"));
    expect(state.error).toBeTruthy();
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("returns the Lithuanian text for wrong credentials", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials" } });
    const state = await signIn({}, form("jonas@example.com", "abcdef"));
    expect(state.error).toBe("Neteisingas el. pašto adresas arba slaptažodis.");
  });

  it("signs in with trimmed email and redirects to /deals", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    await expect(signIn({}, form(" jonas@example.com ", "abcdef"))).rejects.toThrow("REDIRECT:/deals");
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "jonas@example.com", password: "abcdef" });
  });
});

describe("signUp", () => {
  it("rejects a short password before calling Supabase", async () => {
    const state = await signUp({}, form("jonas@example.com", "abc"));
    expect(state.error).toBe("Slaptažodis turi būti bent 6 simbolių ilgio.");
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("returns the Lithuanian text for a taken email", async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: { code: "user_already_exists" } });
    const state = await signUp({}, form("jonas@example.com", "abcdef"));
    expect(state.error).toBe("Šis el. pašto adresas jau užregistruotas.");
  });

  it("asks to confirm the email when no session is returned", async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    const state = await signUp({}, form("jonas@example.com", "abcdef"));
    expect(state.error).toBeUndefined();
    expect(state.message).toBe("Paskyra sukurta. Patvirtinkite el. pašto adresą ir prisijunkite.");
    expect(redirect).not.toHaveBeenCalled();
  });

  it("redirects to /deals when the account is created with a session", async () => {
    auth.signUp.mockResolvedValue({ data: { session: { access_token: "t" } }, error: null });
    await expect(signUp({}, form("jonas@example.com", "abcdef"))).rejects.toThrow("REDIRECT:/deals");
  });
});

describe("signOut", () => {
  it("signs out and redirects to /login", async () => {
    auth.signOut.mockResolvedValue({ error: null });
    await expect(signOut()).rejects.toThrow("REDIRECT:/login");
    expect(auth.signOut).toHaveBeenCalledOnce();
  });
});
