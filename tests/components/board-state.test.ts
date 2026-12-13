import { describe, it, expect } from "vitest";
import { toBoardDeal, type DealRow } from "@/components/deals/board-state";

const row: DealRow = {
  id: "d1",
  title: "Svetainė",
  amount: 2400,
  stage: "negotiation",
  position: 3,
  contact_id: "k1",
  company_id: "c1",
  contacts: { first_name: "Jonas", last_name: "Jonaitis" },
  companies: { name: "UAB Obuolys" },
};

describe("toBoardDeal", () => {
  it("maps a Supabase row with contact and company to a board card", () => {
    expect(toBoardDeal(row)).toEqual({
      id: "d1",
      title: "Svetainė",
      amount: 2400,
      stage: "negotiation",
      position: 3,
      contactId: "k1",
      companyId: "c1",
      contactName: "Jonas Jonaitis",
      companyName: "UAB Obuolys",
    });
  });

  it("turns a numeric string amount into a number and keeps an empty amount null", () => {
    expect(toBoardDeal({ ...row, amount: "150.50" }).amount).toBe(150.5);
    expect(toBoardDeal({ ...row, amount: null }).amount).toBeNull();
  });

  it("leaves names empty when the contact or company is missing", () => {
    const deal = toBoardDeal({
      ...row,
      contact_id: null,
      contacts: null,
      companies: null,
      company_id: null,
    });
    expect(deal.contactName).toBeNull();
    expect(deal.companyName).toBeNull();
    expect(deal.contactId).toBeNull();
    expect(deal.companyId).toBeNull();
  });

  it("shows only the first name when the last name is empty", () => {
    expect(
      toBoardDeal({ ...row, contacts: { first_name: "Ona", last_name: null } }).contactName,
    ).toBe("Ona");
  });
});
