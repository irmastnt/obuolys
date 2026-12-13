import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

import { ConfirmDelete } from "@/components/app/confirm-delete";
import type { ActionState } from "@/lib/action-state";

function renderDelete(action: () => Promise<ActionState>, redirectTo?: string) {
  render(
    <ConfirmDelete
      title="Ištrinti įmonę?"
      description="Kontaktai liks."
      action={action}
      successMessage="Įmonė ištrinta."
      redirectTo={redirectTo}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Ištrinti" }));
}

beforeEach(() => vi.clearAllMocks());

describe("ConfirmDelete", () => {
  it("asks for confirmation before calling the action", async () => {
    const action = vi.fn(async () => ({ ok: true }));
    renderDelete(action);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Ištrinti įmonę?");
    expect(dialog).toHaveTextContent("Kontaktai liks.");
    expect(action).not.toHaveBeenCalled();
  });

  it("does nothing when cancelled", async () => {
    const action = vi.fn(async () => ({ ok: true }));
    renderDelete(action);
    fireEvent.click(await screen.findByRole("button", { name: "Atšaukti" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(action).not.toHaveBeenCalled();
  });

  it("deletes, shows a success toast and redirects", async () => {
    const action = vi.fn(async () => ({ ok: true }));
    renderDelete(action, "/companies");
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Ištrinti" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Įmonė ištrinta."));
    expect(action).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledWith("/companies");
  });

  it("shows the error toast and stays on the page when deleting fails", async () => {
    const action = vi.fn(async () => ({ error: "Nepavyko ištrinti. Bandykite dar kartą." }));
    renderDelete(action, "/companies");
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Ištrinti" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Nepavyko ištrinti. Bandykite dar kartą."),
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });
});
