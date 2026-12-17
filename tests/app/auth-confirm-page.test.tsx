import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

const auth = vi.hoisted(() => ({ verifyOtp: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth })),
}));

// Real redirect() throws; the mock does the same so code after it never runs.
const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
);
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));

import ConfirmPage, { metadata } from "@/app/(auth)/auth/confirm/page";

const EXPIRED = "REDIRECT:/forgot-password?expired=1";
// The app's server client uses the PKCE flow, so real links carry a "pkce_" prefix.
const TOKEN = `pkce_${"8a".repeat(28)}`;

function page(search: Record<string, string>) {
  return ConfirmPage({ searchParams: Promise.resolve(search) });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("/auth/confirm page", () => {
  it("shows a Tęsti button with the token and does not use the token on open", async () => {
    const { container } = render(await page({ token_hash: TOKEN, type: "recovery" }));
    expect(screen.getByRole("button", { name: "Tęsti" })).toBeInTheDocument();
    const hidden = container.querySelector('input[name="token_hash"]') as HTMLInputElement;
    expect(hidden.type).toBe("hidden");
    expect(hidden.value).toBe(TOKEN);
    // Opening the link (GET) must not log anyone in: only the button does.
    expect(auth.verifyOtp).not.toHaveBeenCalled();
  });

  it("sends to the expired page when the token is missing", async () => {
    const cases: Record<string, string>[] = [
      { type: "recovery" },
      { token_hash: "", type: "recovery" },
      {},
    ];
    for (const search of cases) {
      await expect(page(search)).rejects.toThrow(EXPIRED);
    }
    expect(auth.verifyOtp).not.toHaveBeenCalled();
  });

  it("sends to the expired page for any type other than recovery", async () => {
    for (const type of ["signup", "magiclink", "RECOVERY", ""]) {
      await expect(page({ token_hash: TOKEN, type })).rejects.toThrow(EXPIRED);
    }
    await expect(page({ token_hash: TOKEN })).rejects.toThrow(EXPIRED);
  });

  it("sends to the expired page when the token is not a token (wrong characters or length)", async () => {
    for (const token_hash of ["<script>", "abc", "pkce_", "ABC123XYZ456", "a".repeat(200)]) {
      await expect(page({ token_hash, type: "recovery" })).rejects.toThrow(EXPIRED);
    }
    expect(auth.verifyOtp).not.toHaveBeenCalled();
  });

  it("tells the browser not to send the page address (with the token) to other sites", () => {
    expect(metadata.referrer).toBe("no-referrer");
  });
});
