import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

const getClaims = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: { getClaims } })),
}));

// Real redirect() throws, so the layout never renders for a logged-out visitor.
const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirect(url),
  usePathname: () => "/deals",
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(search.value),
}));
const search = vi.hoisted(() => ({ value: "" }));
const success = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { success } }));
vi.mock("@/app/(auth)/actions", () => ({ signOut: vi.fn() }));

import AppLayout from "@/app/(app)/layout";

beforeEach(() => {
  vi.clearAllMocks();
  search.value = "";
});

describe("AppLayout", () => {
  it("redirects to /login when there is no valid session (defence in depth)", async () => {
    getClaims.mockResolvedValue({ data: null, error: null });
    await expect(AppLayout({ children: <p>Turinys</p> })).rejects.toThrow("REDIRECT:/login");
  });

  it("redirects to /login when the token is invalid", async () => {
    getClaims.mockResolvedValue({ data: null, error: { message: "invalid JWT" } });
    await expect(AppLayout({ children: <p>Turinys</p> })).rejects.toThrow("REDIRECT:/login");
  });

  it("renders the sidebar and page for a logged-in user", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } }, error: null });
    render(await AppLayout({ children: <p>Turinys</p> }));
    expect(screen.getByText("Turinys")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Atsijungti" })).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("shows the one-time notice after a password change", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } }, error: null });
    search.value = "notice=password-changed";
    render(await AppLayout({ children: <p>Turinys</p> }));
    expect(await screen.findByText("Turinys")).toBeInTheDocument();
    await vi.waitFor(() => expect(success).toHaveBeenCalled());
    expect(success.mock.calls[0][0]).toBe("Slaptažodis pakeistas.");
  });
});
