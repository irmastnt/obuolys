import { describe, it, expect } from "vitest";
import { STAGES, stageLabel, nextPosition, companyFilter } from "@/lib/deals";

describe("STAGES", () => {
  it("atitinka deal_stage enum reikšmes ta pačia tvarka kaip lentos stulpeliai", () => {
    expect(STAGES.map((s) => s.value)).toEqual([
      "new",
      "contacted",
      "negotiation",
      "won",
      "lost",
    ]);
  });

  it("turi lietuviškus pavadinimus kaip PRD FR-9", () => {
    expect(STAGES.map((s) => s.label)).toEqual([
      "Naujas",
      "Susisiekta",
      "Derybos",
      "Laimėtas",
      "Pralaimėtas",
    ]);
  });
});

describe("stageLabel", () => {
  it("grąžina etapo pavadinimą lietuviškai", () => {
    expect(stageLabel("negotiation")).toBe("Derybos");
  });
});

describe("nextPosition", () => {
  const deals = [
    { stage: "new" as const, position: 0 },
    { stage: "new" as const, position: 5 },
    { stage: "won" as const, position: 9 },
  ];

  it("tuščiame stulpelyje grąžina 0", () => {
    expect(nextPosition(deals, "contacted")).toBe(0);
    expect(nextPosition([], "new")).toBe(0);
  });

  it("grąžina didžiausią to stulpelio poziciją + 1 (kortelė į galą)", () => {
    expect(nextPosition(deals, "new")).toBe(6);
  });

  it("nepaiso kitų stulpelių pozicijų", () => {
    expect(nextPosition(deals, "new")).not.toBe(10);
    expect(nextPosition(deals, "won")).toBe(10);
  });
});

describe("companyFilter", () => {
  const companies = [{ id: "3f1c2a4e-0000-4000-8000-000000000001" }];

  it("grąžina ?company= reikšmę, kai tai vartotojo įmonė", () => {
    expect(companyFilter("3f1c2a4e-0000-4000-8000-000000000001", companies)).toBe(
      "3f1c2a4e-0000-4000-8000-000000000001",
    );
  });

  it("ignoruoja tuščią, neteisingą, svetimą ar kartotinę reikšmę", () => {
    expect(companyFilter(undefined, companies)).toBeNull();
    expect(companyFilter("", companies)).toBeNull();
    expect(companyFilter("ne-uuid", companies)).toBeNull();
    expect(companyFilter("3f1c2a4e-0000-4000-8000-000000000999", companies)).toBeNull();
    expect(
      companyFilter(["3f1c2a4e-0000-4000-8000-000000000001", "x"], companies),
    ).toBeNull();
  });
});
