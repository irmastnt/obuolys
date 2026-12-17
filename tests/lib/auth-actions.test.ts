import { describe, it, expect, vi, beforeEach } from "vitest";

const auth = {
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  verifyOtp: vi.fn(),
  updateUser: vi.fn(),
};

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth })),
}));

// Real redirect() throws; the mock does the same so code after it never runs.
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));

// updatePassword gets its client from requireUser(); throws like the real one without a session.
const requireUser = vi.fn();
vi.mock("@/lib/auth/require-user", () => ({ requireUser: () => requireUser() }));

import {
  confirmRecovery,
  requestPasswordReset,
  signIn,
  signUp,
  signOut,
  updatePassword,
} from "@/app/(auth)/actions";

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
    await expect(signIn({}, form(" jonas@example.com ", "abcdef"))).rejects.toThrow(
      "REDIRECT:/deals",
    );
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: "jonas@example.com",
      password: "abcdef",
    });
  });
});

describe("signUp", () => {
  it("rejects a short password before calling Supabase", async () => {
    const state = await signUp({}, form("jonas@example.com", "abc"));
    expect(state.error).toBe("Slaptažodis turi būti bent 6 simbolių ilgio.");
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("returns the Lithuanian text for a taken email", async () => {
    auth.signUp.mockResolvedValue({
      data: { session: null },
      error: { code: "user_already_exists" },
    });
    const state = await signUp({}, form("jonas@example.com", "abcdef"));
    expect(state.error).toBe("Šis el. pašto adresas jau užregistruotas.");
  });

  it("sends the user to the login page when the email must be confirmed first", async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    await expect(signUp({}, form("jonas@example.com", "abcdef"))).rejects.toThrow(
      "REDIRECT:/login?registered=1",
    );
  });

  it("redirects to /deals when the account is created with a session", async () => {
    auth.signUp.mockResolvedValue({ data: { session: { access_token: "t" } }, error: null });
    await expect(signUp({}, form("jonas@example.com", "abcdef"))).rejects.toThrow(
      "REDIRECT:/deals",
    );
  });
});

describe("signOut", () => {
  it("signs out and redirects to /login", async () => {
    auth.signOut.mockResolvedValue({ error: null });
    await expect(signOut()).rejects.toThrow("REDIRECT:/login");
    expect(auth.signOut).toHaveBeenCalledOnce();
  });
});

describe("requestPasswordReset", () => {
  const SENT =
    "Jei šiuo adresu yra paskyra, išsiuntėme laišką slaptažodžiui atkurti. Patikrinkite el. paštą.";

  function emailForm(email: string) {
    const data = new FormData();
    data.set("email", email);
    return data;
  }

  it("returns a validation error and does not call Supabase", async () => {
    const state = await requestPasswordReset({}, emailForm("jonas@"));
    expect(state).toEqual({ error: "Neteisingas el. pašto adresas." });
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("asks for an email when the field is empty", async () => {
    const state = await requestPasswordReset({}, emailForm("  "));
    expect(state).toEqual({ error: "Įveskite el. pašto adresą." });
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("sends with the trimmed email and no redirectTo (link comes from the template)", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    await requestPasswordReset({}, emailForm(" jonas@example.com "));
    expect(auth.resetPasswordForEmail).toHaveBeenCalledTimes(1);
    expect(auth.resetPasswordForEmail.mock.calls[0]).toEqual(["jonas@example.com"]);
  });

  it("returns the same neutral state on success, unknown account and rate limit", async () => {
    // Supabase answers an unknown address like a success: no error.
    auth.resetPasswordForEmail.mockResolvedValueOnce({ data: {}, error: null });
    const success = await requestPasswordReset({}, emailForm("jonas@example.com"));
    auth.resetPasswordForEmail.mockResolvedValueOnce({ data: {}, error: null });
    const unknown = await requestPasswordReset({}, emailForm("nera@example.com"));
    auth.resetPasswordForEmail.mockResolvedValueOnce({
      data: null,
      error: { code: "over_email_send_rate_limit", message: "email rate limit exceeded" },
    });
    const limited = await requestPasswordReset({}, emailForm("jonas@example.com"));

    expect(success).toEqual({ message: SENT });
    expect(unknown).toEqual(success);
    expect(limited).toEqual(success);
  });

  it("treats any 429 (too many requests) as sent, even without an error code", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({
      data: null,
      error: { status: 429, message: "email rate limit exceeded" },
    });
    const state = await requestPasswordReset({}, emailForm("jonas@example.com"));
    expect(state).toEqual({ message: SENT });
  });

  it("returns the generic error for other Supabase failures", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({
      data: null,
      error: { message: "fetch failed" },
    });
    const state = await requestPasswordReset({}, emailForm("jonas@example.com"));
    expect(state).toEqual({ error: "Įvyko klaida. Bandykite dar kartą." });
  });
});

describe("confirmRecovery", () => {
  const EXPIRED = "REDIRECT:/forgot-password?expired=1";
  const TOKEN = `pkce_${"8a".repeat(28)}`;

  function tokenForm(token: string | null, extra: Record<string, string> = {}) {
    const data = new FormData();
    if (token !== null) data.set("token_hash", token);
    for (const [key, value] of Object.entries(extra)) data.set(key, value);
    return data;
  }

  it("verifies the recovery token and sends the user to /reset-password", async () => {
    auth.verifyOtp.mockResolvedValue({ data: {}, error: null });
    await expect(confirmRecovery({}, tokenForm(TOKEN))).rejects.toThrow("REDIRECT:/reset-password");
    expect(auth.verifyOtp).toHaveBeenCalledWith({ type: "recovery", token_hash: TOKEN });
  });

  it("sends to the expired page without calling Supabase when the token is missing", async () => {
    for (const token of [null, "", "   ", "<script>", "abc", "a".repeat(200)]) {
      await expect(confirmRecovery({}, tokenForm(token))).rejects.toThrow(EXPIRED);
    }
    expect(auth.verifyOtp).not.toHaveBeenCalled();
  });

  it("sends to the expired page when Supabase rejects the token", async () => {
    auth.verifyOtp.mockResolvedValue({ data: {}, error: { code: "otp_expired" } });
    await expect(confirmRecovery({}, tokenForm(TOKEN))).rejects.toThrow(EXPIRED);
  });

  it("always uses type recovery and fixed targets, whatever else the form sends", async () => {
    auth.verifyOtp.mockResolvedValue({ data: {}, error: null });
    const form = tokenForm(TOKEN, { type: "signup", next: "https://evil.example" });
    await expect(confirmRecovery({}, form)).rejects.toThrow("REDIRECT:/reset-password");
    expect(auth.verifyOtp).toHaveBeenCalledWith({ type: "recovery", token_hash: TOKEN });
  });
});

describe("updatePassword", () => {
  const EXPIRED = "REDIRECT:/forgot-password?expired=1";

  function passwordForm(password: string, confirmPassword: string) {
    const data = new FormData();
    data.set("password", password);
    data.set("confirmPassword", confirmPassword);
    return data;
  }

  // A separate client from createClient()'s, so the tests prove the session's client is used.
  const sessionAuth = { updateUser: vi.fn(), signOut: vi.fn() };

  function signedIn() {
    requireUser.mockResolvedValue({ supabase: { auth: sessionAuth }, userId: "user-1" });
  }

  it("sends to the expired page without changing anything when there is no session", async () => {
    requireUser.mockRejectedValue(new Error("Prisijungimas nebegalioja. Prisijunkite iš naujo."));
    await expect(updatePassword({}, passwordForm("naujas1", "naujas1"))).rejects.toThrow(EXPIRED);
    expect(sessionAuth.updateUser).not.toHaveBeenCalled();
  });

  it("checks the session before reading the form", async () => {
    requireUser.mockRejectedValue(new Error("no session"));
    await expect(updatePassword({}, passwordForm("abc", "xyz"))).rejects.toThrow(EXPIRED);
  });

  it("rejects passwords that do not match", async () => {
    signedIn();
    const state = await updatePassword({}, passwordForm("naujas1", "naujas2"));
    expect(state).toEqual({ error: "Slaptažodžiai nesutampa." });
    expect(sessionAuth.updateUser).not.toHaveBeenCalled();
  });

  it("rejects a too short password", async () => {
    signedIn();
    const state = await updatePassword({}, passwordForm("abc", "abc"));
    expect(state).toEqual({ error: "Slaptažodis turi būti bent 6 simbolių ilgio." });
    expect(sessionAuth.updateUser).not.toHaveBeenCalled();
  });

  it("returns the Lithuanian text when the new password equals the old one", async () => {
    signedIn();
    sessionAuth.updateUser.mockResolvedValue({ data: { user: null }, error: { code: "same_password" } });
    const state = await updatePassword({}, passwordForm("senas12", "senas12"));
    expect(state).toEqual({ error: "Naujas slaptažodis turi skirtis nuo senojo." });
  });

  it("returns the generic error for other Supabase failures", async () => {
    signedIn();
    sessionAuth.updateUser.mockResolvedValue({ data: { user: null }, error: { message: "fetch failed" } });
    const state = await updatePassword({}, passwordForm("naujas1", "naujas1"));
    expect(state).toEqual({ error: "Įvyko klaida. Bandykite dar kartą." });
  });

  it("saves the password untrimmed and redirects to /deals with the notice", async () => {
    signedIn();
    sessionAuth.updateUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    sessionAuth.signOut.mockResolvedValue({ error: null });
    await expect(updatePassword({}, passwordForm(" naujas1 ", " naujas1 "))).rejects.toThrow(
      "REDIRECT:/deals?notice=password-changed",
    );
    expect(requireUser).toHaveBeenCalledOnce();
    expect(sessionAuth.updateUser).toHaveBeenCalledWith({ password: " naujas1 " });
    // Whoever else was signed in (the reason for a reset) loses their session.
    expect(sessionAuth.signOut).toHaveBeenCalledWith({ scope: "others" });
  });

  it("tells the user when other sessions could not be signed out", async () => {
    signedIn();
    sessionAuth.updateUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
    sessionAuth.signOut.mockResolvedValue({ error: { message: "fetch failed" } });
    await expect(updatePassword({}, passwordForm("naujas1", "naujas1"))).rejects.toThrow(
      "REDIRECT:/deals?notice=password-changed-sessions-kept",
    );
  });

  it("keeps other sessions when the password was not changed", async () => {
    signedIn();
    sessionAuth.updateUser.mockResolvedValue({ data: { user: null }, error: { code: "same_password" } });
    await updatePassword({}, passwordForm("senas12", "senas12"));
    expect(sessionAuth.signOut).not.toHaveBeenCalled();
  });
});
