import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { AuthForm } from "@/app/(auth)/auth-form";

type State = { error?: string; message?: string };

function renderForm(action = vi.fn(async (): Promise<State> => ({ error: "Įveskite el. pašto adresą." }))) {
  render(
    <AuthForm
      action={action}
      submitLabel="Prisijungti"
      pendingLabel="Jungiamasi…"
      autoCompleteMode="current-password"
      switchText="Neturite paskyros?"
      switchLinkLabel="Užsiregistruokite"
      switchHref="/signup"
    />,
  );
  return action;
}

describe("AuthForm", () => {
  it("shows an informational message neutrally, not as an error", async () => {
    renderForm(vi.fn(async () => ({ message: "Paskyra sukurta. Patvirtinkite el. pašto adresą ir prisijunkite." })));
    fireEvent.submit(screen.getByRole("button", { name: "Prisijungti" }).closest("form") as HTMLFormElement);
    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("Paskyra sukurta.");
    expect(status.className).not.toContain("destructive");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("renders Lithuanian labels, a submit button and the switch link", () => {
    renderForm();
    expect(screen.getByLabelText("El. paštas")).toHaveAttribute("name", "email");
    expect(screen.getByLabelText("Slaptažodis")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Prisijungti" })).toHaveAttribute("type", "submit");
    expect(screen.getByRole("link", { name: "Užsiregistruokite" })).toHaveAttribute("href", "/signup");
  });

  it("shows the error returned by the action", async () => {
    const action = renderForm();
    fireEvent.submit(screen.getByRole("button", { name: "Prisijungti" }).closest("form") as HTMLFormElement);
    expect(await screen.findByRole("alert")).toHaveTextContent("Įveskite el. pašto adresą.");
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
  });
});
