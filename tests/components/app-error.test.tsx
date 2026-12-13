import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import AppError from "@/app/(app)/error";

describe("app error boundary", () => {
  it("shows a Lithuanian message and retries on click", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    render(<AppError error={new Error("db down")} unstable_retry={retry} />);

    expect(screen.getByRole("heading", { name: "Nepavyko įkelti duomenų" })).toBeInTheDocument();
    expect(screen.queryByText("db down")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Bandyti dar kartą" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
