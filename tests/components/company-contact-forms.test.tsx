import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";

vi.mock("@/app/(app)/companies/actions", () => ({
  createCompany: vi.fn(),
  updateCompany: vi.fn(),
}));
vi.mock("@/app/(app)/contacts/actions", () => ({ createContact: vi.fn(), updateContact: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { CompanyForm } from "@/components/companies/company-form";
import { ContactForm } from "@/components/contacts/contact-form";
import { ContactList, contactName } from "@/components/contacts/contact-list";

const COMPANY = { id: "c1", name: "UAB Ąžuolas", website: "azuolas.lt", notes: null };

describe("CompanyForm", () => {
  it("creates by default", async () => {
    render(<CompanyForm />);
    fireEvent.click(screen.getByRole("button", { name: "Nauja įmonė" }));
    expect(await screen.findByRole("dialog", { name: "Nauja įmonė" })).toBeInTheDocument();
    expect(screen.getByLabelText("Pavadinimas")).toHaveValue("");
  });

  it("fills the fields when editing", async () => {
    render(<CompanyForm company={COMPANY} />);
    fireEvent.click(screen.getByRole("button", { name: "Redaguoti" }));
    expect(await screen.findByRole("dialog", { name: "Redaguoti įmonę" })).toBeInTheDocument();
    expect(screen.getByLabelText("Pavadinimas")).toHaveValue("UAB Ąžuolas");
    expect(screen.getByLabelText("Svetainė")).toHaveValue("azuolas.lt");
    expect(screen.getByLabelText("Pastabos")).toHaveValue("");
  });
});

describe("ContactForm", () => {
  it("shows the contact fields and 'no company' by default", async () => {
    render(<ContactForm companies={[COMPANY]} />);
    fireEvent.click(screen.getByRole("button", { name: "Naujas kontaktas" }));
    await screen.findByRole("dialog", { name: "Naujas kontaktas" });
    expect(screen.getByLabelText("Vardas")).toHaveAttribute("name", "first_name");
    expect(screen.getByLabelText("El. paštas")).toHaveAttribute("type", "email");
    expect(screen.getByRole("combobox", { name: "Įmonė" })).toHaveTextContent("Be įmonės");
  });

  it("preselects the contact's company when editing", async () => {
    const contact = {
      id: "k1",
      first_name: "Jonas",
      last_name: null,
      email: null,
      phone: null,
      company_id: "c1",
    };
    render(<ContactForm contact={contact} companies={[COMPANY]} />);
    fireEvent.click(screen.getByRole("button", { name: "Redaguoti" }));
    await screen.findByRole("dialog", { name: "Redaguoti kontaktą" });
    expect(screen.getByLabelText("Vardas")).toHaveValue("Jonas");
    expect(screen.getByRole("combobox", { name: "Įmonė" })).toHaveTextContent("UAB Ąžuolas");
  });
});

describe("ContactList", () => {
  it("joins first and last name, skipping an empty last name", () => {
    expect(contactName({ first_name: "Jonas", last_name: "Jonaitis" })).toBe("Jonas Jonaitis");
    expect(contactName({ first_name: "Jonas", last_name: null })).toBe("Jonas");
  });

  it("links each contact and shows email and company", () => {
    render(
      <ContactList
        emptyText="Nėra."
        contacts={[
          {
            id: "k1",
            first_name: "Jonas",
            last_name: null,
            email: "j@x.lt",
            companies: { name: "UAB Ąžuolas" },
          },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Jonas" })).toHaveAttribute("href", "/contacts/k1");
    expect(screen.getByText("j@x.lt")).toBeInTheDocument();
    expect(screen.getByText("UAB Ąžuolas")).toBeInTheDocument();
  });

  it("shows the empty text when there are no contacts", () => {
    render(<ContactList contacts={[]} emptyText="Kontaktų nerasta." />);
    expect(screen.getByText("Kontaktų nerasta.")).toBeInTheDocument();
  });
});
