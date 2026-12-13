import { describe, it, expect } from "vitest";
import { companySchema } from "@/lib/validation/company";
import { contactSchema } from "@/lib/validation/contact";

const COMPANY_ID = "8f14e45f-ceea-467a-9575-6f0c1b2d3e4a";

describe("companySchema", () => {
  it("accepts a name only and turns empty optional fields into null", () => {
    const result = companySchema.parse({ name: "UAB Ąžuolas", website: "", notes: "   " });
    expect(result).toEqual({ name: "UAB Ąžuolas", website: null, notes: null });
  });

  it("treats missing optional fields (null / undefined) as null", () => {
    const result = companySchema.parse({ name: "UAB Ąžuolas", website: null });
    expect(result).toEqual({ name: "UAB Ąžuolas", website: null, notes: null });
  });

  it("trims text fields", () => {
    const result = companySchema.parse({ name: "  UAB Ąžuolas ", website: " azuolas.lt ", notes: " x " });
    expect(result).toEqual({ name: "UAB Ąžuolas", website: "azuolas.lt", notes: "x" });
  });

  it("requires the name (empty, whitespace-only or missing)", () => {
    for (const name of ["", "   ", null, undefined]) {
      const result = companySchema.safeParse({ name });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toEqual(["name"]);
        expect(result.error.issues[0].message).toBe("Įveskite įmonės pavadinimą.");
      }
    }
  });
});

describe("contactSchema", () => {
  it("accepts a first name only, everything else becomes null", () => {
    const result = contactSchema.parse({ first_name: "Petras", last_name: "", email: "", phone: "", company_id: "" });
    expect(result).toEqual({ first_name: "Petras", last_name: null, email: null, phone: null, company_id: null });
  });

  it("keeps filled fields, trimmed", () => {
    const result = contactSchema.parse({
      first_name: " Žydrūnė ",
      last_name: " Šimkutė ",
      email: " zydrune@example.lt ",
      phone: " +370 600 00000 ",
      company_id: COMPANY_ID,
    });
    expect(result).toEqual({
      first_name: "Žydrūnė",
      last_name: "Šimkutė",
      email: "zydrune@example.lt",
      phone: "+370 600 00000",
      company_id: COMPANY_ID,
    });
  });

  it("requires the first name", () => {
    for (const first_name of ["", "  ", null]) {
      const result = contactSchema.safeParse({ first_name });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path).toEqual(["first_name"]);
        expect(result.error.issues[0].message).toBe("Įveskite vardą.");
      }
    }
  });

  it("validates email format only when an email is entered", () => {
    expect(contactSchema.safeParse({ first_name: "Petras", email: "   " }).success).toBe(true);
    const result = contactSchema.safeParse({ first_name: "Petras", email: "petras@" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(["email"]);
      expect(result.error.issues[0].message).toBe("Neteisingas el. pašto adresas.");
    }
  });

  it("rejects a company id that is not a UUID", () => {
    const result = contactSchema.safeParse({ first_name: "Petras", company_id: "abc" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(["company_id"]);
      expect(result.error.issues[0].message).toBe("Pasirinkta netinkama įmonė.");
    }
  });
});
