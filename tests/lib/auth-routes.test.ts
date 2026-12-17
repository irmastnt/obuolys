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

  it("treats /forgot-password like /login (public)", () => {
    expect(authRedirectTarget("/forgot-password", false)).toBeNull();
    expect(authRedirectTarget("/forgot-password", true)).toBe("/deals");
  });

  it("always lets /auth/confirm through, logged in or not", () => {
    expect(authRedirectTarget("/auth/confirm", false)).toBeNull();
    expect(authRedirectTarget("/auth/confirm", true)).toBeNull();
  });

  it("keeps /reset-password protected: logged-in user stays, logged-out goes to /login", () => {
    expect(authRedirectTarget("/reset-password", true)).toBeNull();
    expect(authRedirectTarget("/reset-password", false)).toBe("/login");
  });

  it("does not open look-alike or nested paths of /auth/confirm", () => {
    expect(authRedirectTarget("/auth/confirmx", false)).toBe("/login");
    expect(authRedirectTarget("/auth/confirm/x", false)).toBe("/login");
    expect(authRedirectTarget("/auth", false)).toBe("/login");
    expect(authRedirectTarget("/forgot-passwordx", false)).toBe("/login");
  });
});
