import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";

const updatePassword = vi.hoisted(() => vi.fn());
vi.mock("@/app/(auth)/actions", () => ({ updatePassword }));

import { ResetPasswordForm } from "@/app/(auth)/reset-password/reset-password-form";

describe("ResetPasswordForm", () => {
  it("sends both fields and shows the returned error to the user", async () => {
    updatePassword.mockResolvedValue({ error: "Slaptažodžiai nesutampa." });
    render(<ResetPasswordForm />);
    fireEvent.change(screen.getByLabelText("Naujas slaptažodis"), { target: { value: "naujas1" } });
    fireEvent.change(screen.getByLabelText("Pakartokite slaptažodį"), {
      target: { value: "naujas2" },
    });
    const button = screen.getByRole("button", { name: "Išsaugoti slaptažodį" });
    fireEvent.submit(button.closest("form") as HTMLFormElement);

    expect(await screen.findByRole("alert")).toHaveTextContent("Slaptažodžiai nesutampa.");
    const sent = updatePassword.mock.calls[0][1] as FormData;
    expect(sent.get("password")).toBe("naujas1");
    expect(sent.get("confirmPassword")).toBe("naujas2");
  });
});
