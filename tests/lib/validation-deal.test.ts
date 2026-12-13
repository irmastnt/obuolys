import { describe, it, expect } from "vitest";
import { dealSchema } from "@/lib/validation/deal";

const CONTACT = "3f1c2a7e-8b4d-4c1e-9a2b-1d2e3f4a5b6c";
const COMPANY = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

const valid = {
  title: "Svetainės kūrimas",
  amount: "2400",
  stage: "new",
  contact_id: CONTACT,
  company_id: "",
};

function errorFor(input: Record<string, unknown>, field: string) {
  const result = dealSchema.safeParse(input);
  if (result.success) return undefined;
  return result.error.issues.find((i) => i.path[0] === field)?.message;
}

describe("dealSchema", () => {
  it("priima teisingus duomenis ir paverčia sumą skaičiumi, tuščią id — null", () => {
    expect(dealSchema.parse(valid)).toEqual({
      title: "Svetainės kūrimas",
      amount: 2400,
      stage: "new",
      contact_id: CONTACT,
      company_id: null,
    });
  });

  describe("pavadinimas", () => {
    it("privalomas", () => {
      expect(errorFor({ ...valid, title: "" }, "title")).toBe("Įveskite pavadinimą.");
    });

    it("vien tarpai neskaitomi kaip pavadinimas", () => {
      expect(errorFor({ ...valid, title: "   " }, "title")).toBe("Įveskite pavadinimą.");
    });

    it("apkarpomas", () => {
      expect(dealSchema.parse({ ...valid, title: "  A  " }).title).toBe("A");
    });
  });

  describe("suma", () => {
    it.each([
      ["0", 0],
      ["2400", 2400],
      ["1234567.89", 1234567.89],
      ["1234567,89", 1234567.89],
      ["0.5", 0.5],
      [" 10 ", 10],
    ])("priima %j", (input, expected) => {
      expect(dealSchema.parse({ ...valid, amount: input }).amount).toBe(expected);
    });

    it("tuščia suma tampa null", () => {
      expect(dealSchema.parse({ ...valid, amount: "" }).amount).toBeNull();
      expect(dealSchema.parse({ ...valid, amount: "  " }).amount).toBeNull();
      expect(dealSchema.parse({ ...valid, amount: undefined }).amount).toBeNull();
    });

    it("atmeta neigiamą", () => {
      expect(errorFor({ ...valid, amount: "-1" }, "amount")).toBe(
        "Suma negali būti neigiama.",
      );
      expect(errorFor({ ...valid, amount: "-0.01" }, "amount")).toBe(
        "Suma negali būti neigiama.",
      );
    });

    it("atmeta daugiau nei 2 skaitmenis po kablelio", () => {
      expect(errorFor({ ...valid, amount: "0.001" }, "amount")).toBe(
        "Suma gali turėti ne daugiau kaip 2 skaitmenis po kablelio.",
      );
      expect(errorFor({ ...valid, amount: "10.555" }, "amount")).toBeDefined();
    });

    it("atmeta ne skaičių", () => {
      expect(errorFor({ ...valid, amount: "abc" }, "amount")).toBe(
        "Suma turi būti skaičius.",
      );
    });

    it("atmeta sumą, kuri netelpa į numeric(12,2)", () => {
      expect(dealSchema.parse({ ...valid, amount: "9999999999.99" }).amount).toBe(
        9999999999.99,
      );
      expect(errorFor({ ...valid, amount: "10000000000" }, "amount")).toBe(
        "Suma per didelė.",
      );
    });
  });

  describe("etapas", () => {
    it.each(["new", "contacted", "negotiation", "won", "lost"])("priima %s", (stage) => {
      expect(dealSchema.parse({ ...valid, stage }).stage).toBe(stage);
    });

    it("atmeta reikšmę ne iš sąrašo", () => {
      expect(errorFor({ ...valid, stage: "archived" }, "stage")).toBe(
        "Pasirinkite etapą.",
      );
      expect(errorFor({ ...valid, stage: "Naujas" }, "stage")).toBe("Pasirinkite etapą.");
    });
  });

  describe("kontaktas ir įmonė", () => {
    it("priima tik įmonę", () => {
      const parsed = dealSchema.parse({ ...valid, contact_id: "", company_id: COMPANY });
      expect(parsed.contact_id).toBeNull();
      expect(parsed.company_id).toBe(COMPANY);
    });

    it("priima abu", () => {
      expect(dealSchema.parse({ ...valid, company_id: COMPANY }).company_id).toBe(COMPANY);
    });

    it("reikalauja kontakto, įmonės arba abiejų (dizainas 6.1)", () => {
      expect(errorFor({ ...valid, contact_id: "", company_id: "" }, "contact_id")).toBe(
        "Pasirinkite kontaktą, įmonę arba abu.",
      );
    });

    it("atmeta netinkamą id", () => {
      expect(errorFor({ ...valid, contact_id: "123" }, "contact_id")).toBe(
        "Pasirinktas netinkamas kontaktas.",
      );
      expect(errorFor({ ...valid, company_id: "x" }, "company_id")).toBe(
        "Pasirinkta netinkama įmonė.",
      );
    });
  });
});
