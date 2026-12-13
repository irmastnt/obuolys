import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

// Each table resolves to its own rows; calls on the deals query are recorded.
const tables = vi.hoisted(() => ({
  results: {} as Record<string, { data: unknown; error: unknown }>,
  dealCalls: [] as [string, ...unknown[]][],
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: (table: string) => {
      const builder: Record<string, unknown> = {};
      for (const method of ["select", "order", "eq"]) {
        builder[method] = (...args: unknown[]) => {
          if (table === "deals") tables.dealCalls.push([method, ...args]);
          return builder;
        };
      }
      builder.then = (resolve: (v: unknown) => unknown) => resolve(tables.results[table]);
      return builder;
    },
  }),
}));
// Child components have their own tests; here we only check what the page gives them.
vi.mock("@/components/deals/kanban-board", () => ({
  KanbanBoard: (props: object) => <pre data-testid="board">{JSON.stringify(props)}</pre>,
}));
vi.mock("@/components/deals/deal-form", () => ({
  DealForm: (props: { defaultCompanyId?: string | null }) => (
    <button>Naujas sandoris {props.defaultCompanyId ?? "-"}</button>
  ),
}));

import DealsPage from "@/app/(app)/deals/page";

const COMPANY_ID = "3f1c2a4e-0000-4000-8000-000000000001";
const DEAL_ROW = {
  id: "d1",
  title: "Svetainė",
  amount: 2400,
  stage: "new",
  position: 0,
  contact_id: "k1",
  company_id: COMPANY_ID,
  contacts: { first_name: "Jonas", last_name: "Jonaitis" },
  companies: { name: "UAB Ąžuolas" },
};

async function renderPage(search: Record<string, string> = {}) {
  render(await DealsPage({ searchParams: Promise.resolve(search) }));
}

const board = () => JSON.parse(screen.getByTestId("board").textContent ?? "{}");

beforeEach(() => {
  tables.dealCalls = [];
  tables.results = {
    companies: { data: [{ id: COMPANY_ID, name: "UAB Ąžuolas" }], error: null },
    contacts: { data: [{ id: "k1", first_name: "Jonas", last_name: "Jonaitis" }], error: null },
    deals: { data: [DEAL_ROW], error: null },
  };
});

describe("DealsPage", () => {
  it("passes mapped deals and form choices to the board, ordered by position", async () => {
    await renderPage();
    expect(board().deals[0]).toMatchObject({
      id: "d1",
      contactName: "Jonas Jonaitis",
      companyName: "UAB Ąžuolas",
    });
    expect(board().options.contacts).toEqual([{ id: "k1", name: "Jonas Jonaitis" }]);
    expect(tables.dealCalls).toContainEqual(["order", "position"]);
    expect(tables.dealCalls).toContainEqual(["order", "created_at"]);
    expect(tables.dealCalls.some(([m]) => m === "eq")).toBe(false);
    expect(screen.getByLabelText("Įmonės filtras")).toHaveValue("");
  });

  it("filters by ?company= when it is one of the user's companies", async () => {
    await renderPage({ company: COMPANY_ID });
    expect(tables.dealCalls).toContainEqual(["eq", "company_id", COMPANY_ID]);
    expect(screen.getByLabelText("Įmonės filtras")).toHaveValue(COMPANY_ID);
    // New deals made while filtering start with that company.
    expect(screen.getByRole("button", { name: `Naujas sandoris ${COMPANY_ID}` })).toBeVisible();
  });

  it.each([
    ["not a UUID", "ne-uuid'); drop table deals; --"],
    ["a UUID that is not one of the user's companies", "3f1c2a4e-0000-4000-8000-000000000999"],
  ])("ignores ?company= that is %s", async (_name, company) => {
    await renderPage({ company });
    expect(tables.dealCalls.some(([m]) => m === "eq")).toBe(false);
    expect(screen.getByLabelText("Įmonės filtras")).toHaveValue("");
  });

  it("keeps the filter and the board when the filtered company has no deals", async () => {
    tables.results.deals = { data: [], error: null };
    await renderPage({ company: COMPANY_ID });
    expect(screen.queryByText("Sandorių dar nėra")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Įmonės filtras")).toHaveValue(COMPANY_ID);
    expect(board().deals).toEqual([]);
  });

  it("shows the empty state with a create button when there are no deals", async () => {
    tables.results.deals = { data: [], error: null };
    await renderPage();
    expect(screen.getByText("Sandorių dar nėra")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Naujas sandoris -" })).toBeInTheDocument();
  });

  it("sends the user to contacts first when there is nothing to link a deal to", async () => {
    tables.results.deals = { data: [], error: null };
    tables.results.companies = { data: [], error: null };
    tables.results.contacts = { data: [], error: null };
    await renderPage();
    expect(screen.getByRole("link", { name: "Į kontaktus" })).toHaveAttribute("href", "/contacts");
    expect(screen.queryByRole("button", { name: /Naujas sandoris/ })).not.toBeInTheDocument();
  });

  it("fails loudly in Lithuanian when deals cannot be loaded", async () => {
    tables.results.deals = { data: null, error: { message: "boom" } };
    await expect(DealsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "Nepavyko įkelti sandorių.",
    );
  });
});
