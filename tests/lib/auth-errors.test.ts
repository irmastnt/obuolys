import { describe, it, expect } from "vitest";
import { authErrorMessage } from "@/lib/auth/errors";

const WRONG = "Neteisingas el. pašto adresas arba slaptažodis.";
const TAKEN = "Šis el. pašto adresas jau užregistruotas.";
const SHORT = "Slaptažodis per trumpas. Jis turi būti bent 6 simbolių ilgio.";
const GENERIC = "Įvyko klaida. Bandykite dar kartą.";

describe("authErrorMessage", () => {
  it("maps invalid_credentials to wrong email or password", () => {
    expect(authErrorMessage({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe(WRONG);
  });

  it("maps user_already_exists and email_exists to email taken", () => {
    expect(authErrorMessage({ code: "user_already_exists", message: "User already registered" })).toBe(TAKEN);
    expect(authErrorMessage({ code: "email_exists", message: "Email address already exists" })).toBe(TAKEN);
  });

  it("maps weak_password to password too short", () => {
    expect(authErrorMessage({ code: "weak_password", message: "Password should be at least 6 characters." })).toBe(SHORT);
  });

  it("falls back to the message text when no code is present (older servers)", () => {
    expect(authErrorMessage({ message: "Invalid login credentials" })).toBe(WRONG);
    expect(authErrorMessage({ message: "User already registered" })).toBe(TAKEN);
  });

  it("returns a generic Lithuanian text for unknown errors and never leaks English", () => {
    expect(authErrorMessage({ code: "over_request_rate_limit", message: "Rate limit exceeded" })).toBe(GENERIC);
    expect(authErrorMessage({ message: "fetch failed" })).toBe(GENERIC);
    expect(authErrorMessage({})).toBe(GENERIC);
  });
});
