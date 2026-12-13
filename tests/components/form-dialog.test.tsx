import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

import { FormDialog } from "@/components/app/form-dialog";
import { FormField } from "@/components/app/form-field";
import type { ActionState } from "@/lib/action-state";

function renderDialog(action: (state: ActionState, formData: FormData) => Promise<ActionState>) {
  render(
    <FormDialog
      title="Nauja įmonė"
      triggerLabel="Nauja įmonė"
      successMessage="Įmonė sukurta."
      action={action}
    >
      <FormField label="Pavadinimas" name="name" />
    </FormDialog>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Nauja įmonė" }));
}

beforeEach(() => vi.clearAllMocks());

describe("FormDialog", () => {
  it("shows the Lithuanian error and keeps the typed value", async () => {
    const action = vi.fn(async () => ({ error: "Įveskite įmonės pavadinimą." }));
    renderDialog(action);
    const input = await screen.findByLabelText("Pavadinimas");
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Įveskite įmonės pavadinimą.");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(input).toHaveValue("   ");
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("sends the form fields, closes and shows a toast on success", async () => {
    const action = vi.fn(async () => ({ ok: true }));
    renderDialog(action);
    fireEvent.change(await screen.findByLabelText("Pavadinimas"), {
      target: { value: "UAB Ąžuolas" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Įmonė sukurta."));
    const formData = (action.mock.calls[0] as unknown[])[1] as FormData;
    expect(formData.get("name")).toBe("UAB Ąžuolas");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("uses a submit button so Enter submits the form", async () => {
    renderDialog(vi.fn(async () => ({})));
    expect(await screen.findByRole("button", { name: "Išsaugoti" })).toHaveAttribute(
      "type",
      "submit",
    );
  });
});
