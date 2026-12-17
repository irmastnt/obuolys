import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

const getClaims = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: { getClaims } })),
}));

// Real redirect() throws; the mock does the same so code after it never runs.
const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
);
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));
vi.mock("@/app/(auth)/actions", () => ({ updatePassword: vi.fn() }));

import ResetPasswordPage, { metadata } from "@/app/(auth)/reset-password/page";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ResetPasswordPage", () => {
  it("sends a visitor without a session to /login", async () => {
    getClaims.mockResolvedValue({ data: null, error: { message: "invalid JWT" } });
    await expect(ResetPasswordPage()).rejects.toThrow("REDIRECT:/login");
  });

  it("names the account whose password is being changed", async () => {
    getClaims.mockResolvedValue({
      data: { claims: { sub: "user-1", email: "jonas@example.com" } },
      error: null,
    });
    render(await ResetPasswordPage());
    expect(screen.getByText("Keičiate paskyros jonas@example.com slaptažodį.")).toBeInTheDocument();
    expect(screen.getByLabelText("Naujas slaptažodis")).toHaveAttribute("autocomplete", "new-password");
    expect(screen.getByLabelText("Pakartokite slaptažodį")).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
    expect(screen.getByRole("button", { name: "Išsaugoti slaptažodį" })).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("still shows the form when the session has no email", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } }, error: null });
    render(await ResetPasswordPage());
    expect(screen.getByText("Įveskite naują slaptažodį.")).toBeInTheDocument();
  });

  it("has a Lithuanian tab title", () => {
    expect(metadata.title).toBe("Naujas slaptažodis | Mini CRM");
  });
});
