import { describe, it, expect } from "vitest";
import { authRedirectTarget } from "@/lib/auth/routes";

describe("authRedirectTarget", () => {
  it("sends a logged-out visitor of a protected page to /login", () => {
    expect(authRedirectTarget("/contacts", false)).toBe("/login");
    expect(authRedirectTarget("/deals", false)).toBe("/login");
    expect(authRedirectTarget("/", false)).toBe("/login");
  });

  it("lets a logged-out visitor open /login and /signup", () => {
    expect(authRedirectTarget("/login", false)).toBeNull();
    expect(authRedirectTarget("/signup", false)).toBeNull();
  });

  it("sends a logged-in user away from /login and /signup to /deals", () => {
    expect(authRedirectTarget("/login", true)).toBe("/deals");
    expect(authRedirectTarget("/signup", true)).toBe("/deals");
  });

  it("lets a logged-in user open protected pages", () => {
    expect(authRedirectTarget("/contacts", true)).toBeNull();
    expect(authRedirectTarget("/", true)).toBeNull();
  });

  it("does not treat look-alike paths as public", () => {
    expect(authRedirectTarget("/login-admin", false)).toBe("/login");
    expect(authRedirectTarget("/signupx", false)).toBe("/login");
  });
});
