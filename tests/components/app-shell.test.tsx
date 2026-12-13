import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/deals/123" }));
vi.mock("@/app/(auth)/actions", () => ({ signOut: vi.fn() }));

import { Sidebar } from "@/components/app/sidebar";
import { EmptyState } from "@/components/app/empty-state";

describe("Sidebar", () => {
  it("lists the four sections and a sign-out button in Lithuanian", () => {
    render(<Sidebar />);
    for (const label of ["Kontaktai", "Įmonės", "Sandoriai", "Užduotys"]) {
      expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Atsijungti" })).toHaveAttribute("type", "submit");
  });

  it("marks the current section, including nested pages", () => {
    render(<Sidebar />);
    expect(screen.getByRole("link", { name: "Sandoriai" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Kontaktai" })).not.toHaveAttribute("aria-current");
  });
});

describe("EmptyState", () => {
  it("shows the title, description and optional action", () => {
    render(<EmptyState title="Kontaktų dar nėra" description="Sukurkite pirmą kontaktą." action={<button>Naujas</button>} />);
    expect(screen.getByRole("heading", { name: "Kontaktų dar nėra" })).toBeInTheDocument();
    expect(screen.getByText("Sukurkite pirmą kontaktą.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Naujas" })).toBeInTheDocument();
  });
});
