import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
const actions = vi.hoisted(() => ({
  createDeal: vi.fn(),
  updateDeal: vi.fn(),
  deleteDeal: vi.fn(),
}));
vi.mock("@/app/(app)/deals/actions", () => actions);

import { DealForm } from "@/components/deals/deal-form";
import type { BoardDeal, DealOptions } from "@/components/deals/board-state";

const options: DealOptions = {
  contacts: [{ id: "k1", name: "Jonas Jonaitis" }],
  companies: [{ id: "c1", name: "UAB Ąžuolas" }],
};

const deal: BoardDeal = {
  id: "d1",
  title: "Svetainė",
  amount: 2400.5,
  stage: "negotiation",
  position: 0,
  contactId: "k1",
  companyId: "c1",
  contactName: "Jonas Jonaitis",
  companyName: "UAB Ąžuolas",
};

const combobox = (name: string) => screen.getByRole("combobox", { name });

beforeEach(() => vi.clearAllMocks());

describe("DealForm (create)", () => {
  it("starts empty in the 'Naujas' stage without contact or company", async () => {
    render(<DealForm options={options} />);
    fireEvent.click(screen.getByRole("button", { name: "Naujas sandoris" }));
    await screen.findByRole("dialog", { name: "Naujas sandoris" });
    expect(screen.getByLabelText("Pavadinimas")).toHaveValue("");
    expect(screen.getByLabelText("Suma, €")).toHaveValue("");
    expect(combobox("Etapas")).toHaveTextContent("Naujas");
    expect(combobox("Kontaktas")).toHaveTextContent("Be kontakto");
    expect(combobox("Įmonė")).toHaveTextContent("Be įmonės");
    expect(screen.queryByRole("button", { name: "Ištrinti sandorį" })).not.toBeInTheDocument();
  });

  it("preselects the company from the board filter", async () => {
    render(<DealForm options={options} defaultCompanyId="c1" />);
    fireEvent.click(screen.getByRole("button", { name: "Naujas sandoris" }));
    await screen.findByRole("dialog");
    expect(combobox("Įmonė")).toHaveTextContent("UAB Ąžuolas");
  });

  it("sends the form fields to createDeal and shows the server's error", async () => {
    actions.createDeal.mockResolvedValue({ error: "Pasirinkite kontaktą, įmonę arba abu." });
    render(<DealForm options={options} />);
    fireEvent.click(screen.getByRole("button", { name: "Naujas sandoris" }));
    fireEvent.change(await screen.findByLabelText("Pavadinimas"), {
      target: { value: "Logotipas" },
    });
    fireEvent.change(screen.getByLabelText("Suma, €"), { target: { value: "150,50" } });
    fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Pasirinkite kontaktą, įmonę arba abu.",
    );
    const formData: FormData = actions.createDeal.mock.calls[0][1];
    expect(formData.get("title")).toBe("Logotipas");
    expect(formData.get("amount")).toBe("150,50");
    expect(formData.get("stage")).toBe("new");
    expect(formData.get("contact_id")).toBe("");
    expect(formData.get("company_id")).toBe("");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes with a success message when the deal is saved", async () => {
    actions.createDeal.mockResolvedValue({ ok: true });
    render(<DealForm options={options} />);
    fireEvent.click(screen.getByRole("button", { name: "Naujas sandoris" }));
    fireEvent.change(await screen.findByLabelText("Pavadinimas"), { target: { value: "X" } });
    fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Sandoris sukurtas."));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("DealForm (edit)", () => {
  it("fills the fields from the deal and saves through updateDeal with its id", async () => {
    actions.updateDeal.mockResolvedValue({ ok: true });
    render(<DealForm deal={deal} options={options} />);
    fireEvent.click(screen.getByRole("button", { name: "Redaguoti sandorį „Svetainė“" }));
    await screen.findByRole("dialog", { name: "Redaguoti sandorį" });
    expect(screen.getByLabelText("Pavadinimas")).toHaveValue("Svetainė");
    expect(screen.getByLabelText("Suma, €")).toHaveValue("2400,5");
    expect(combobox("Etapas")).toHaveTextContent("Derybos");
    expect(combobox("Kontaktas")).toHaveTextContent("Jonas Jonaitis");
    expect(combobox("Įmonė")).toHaveTextContent("UAB Ąžuolas");

    fireEvent.click(screen.getByRole("button", { name: "Išsaugoti" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Sandoris atnaujintas."));
    expect(actions.updateDeal).toHaveBeenCalledWith("d1", {}, expect.any(FormData));
  });

  it("deletes the deal only after confirmation", async () => {
    actions.deleteDeal.mockResolvedValue({ ok: true });
    render(<DealForm deal={deal} options={options} />);
    fireEvent.click(screen.getByRole("button", { name: "Redaguoti sandorį „Svetainė“" }));
    await screen.findByRole("dialog");
    fireEvent.click(screen.getByRole("button", { name: "Ištrinti sandorį" }));

    const confirm = await screen.findByRole("dialog", { name: "Ištrinti sandorį?" });
    expect(actions.deleteDeal).not.toHaveBeenCalled();
    expect(actions.updateDeal).not.toHaveBeenCalled();
    fireEvent.click(within(confirm).getByRole("button", { name: "Ištrinti" }));

    await waitFor(() => expect(actions.deleteDeal).toHaveBeenCalledWith("d1"));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Sandoris ištrintas."));
  });
});
