import { contactName } from "@/components/contacts/contact-list";
import { STAGE_VALUES, type DealStage } from "@/lib/deals";

// One card on the board. The page (task 6.6) maps Supabase rows to this shape.
export type BoardDeal = {
  id: string;
  title: string;
  amount: number | null;
  stage: DealStage;
  position: number;
  // Ids prefill the edit form; names are shown on the card.
  contactId: string | null;
  companyId: string | null;
  contactName: string | null;
  companyName: string | null;
};

// Choices for the contact and company selects in the deal form.
export type DealOptions = {
  contacts: { id: string; name: string }[];
  companies: { id: string; name: string }[];
};

export type KanbanBoardProps = { deals: BoardDeal[]; options: DealOptions };

// One row of the /deals query with its contact and company embedded.
export type DealRow = {
  id: string;
  title: string;
  // numeric(12,2); PostgREST may send it as a string, so both are accepted.
  amount: number | string | null;
  stage: DealStage;
  position: number;
  contact_id: string | null;
  company_id: string | null;
  contacts: { first_name: string; last_name: string | null } | null;
  companies: { name: string } | null;
};

export function toBoardDeal(row: DealRow): BoardDeal {
  return {
    id: row.id,
    title: row.title,
    amount: row.amount === null ? null : Number(row.amount),
    stage: row.stage,
    position: row.position,
    contactId: row.contact_id,
    companyId: row.company_id,
    contactName: row.contacts ? contactName(row.contacts) : null,
    companyName: row.companies?.name ?? null,
  };
}

export type DealMove = { id: string; stage: DealStage; position: number };

export function isStage(value: unknown): value is DealStage {
  return STAGE_VALUES.includes(value as DealStage);
}

export function applyMove(deals: BoardDeal[], move: DealMove): BoardDeal[] {
  return deals.map((d) =>
    d.id === move.id ? { ...d, stage: move.stage, position: move.position } : d,
  );
}

// Cards of one column in board order.
export function columnDeals(deals: BoardDeal[], stage: DealStage): BoardDeal[] {
  return deals.filter((d) => d.stage === stage).sort((a, b) => a.position - b.position);
}

// Sum in whole cents, so 0.1 + 0.2 shows as 0,30 € and not 0,30000000000000004 €.
export function columnTotal(deals: BoardDeal[]): number {
  const cents = deals.reduce((sum, d) => sum + Math.round((d.amount ?? 0) * 100), 0);
  return cents / 100;
}
