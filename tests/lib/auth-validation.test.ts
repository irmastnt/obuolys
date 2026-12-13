import { describe, it, expect } from "vitest";
import { authSchema } from "@/lib/validation/auth";

function firstError(input: unknown) {
  const result = authSchema.safeParse(input);
  return result.success ? null : result.error.issues[0];
}

describe("authSchema", () => {
  it("accepts a valid email and a 6-character password", () => {
    const result = authSchema.safeParse({ email: "jonas@example.com", password: "abcdef" });
    expect(result.success).toBe(true);
  });

  it("trims spaces around the email", () => {
    const result = authSchema.parse({ email: "  jonas@example.com ", password: "abcdef" });
    expect(result.email).toBe("jonas@example.com");
  });

  it("rejects a 5-character password with a Lithuanian message", () => {
    const issue = firstError({ email: "jonas@example.com", password: "abcde" });
    expect(issue?.path).toEqual(["password"]);
    expect(issue?.message).toBe("Slaptažodis turi būti bent 6 simbolių ilgio.");
  });

  it("does not trim the password (6 spaces count as 6 characters)", () => {
    const result = authSchema.parse({ email: "jonas@example.com", password: "      " });
    expect(result.password).toBe("      ");
  });

  it("accepts a password with Lithuanian letters", () => {
    expect(authSchema.safeParse({ email: "a@b.lt", password: "ąčęėįš" }).success).toBe(true);
  });

  it("asks for an email when it is empty or whitespace-only", () => {
    for (const email of ["", "   "]) {
      const issue = firstError({ email, password: "abcdef" });
      expect(issue?.path).toEqual(["email"]);
      expect(issue?.message).toBe("Įveskite el. pašto adresą.");
    }
  });

  it("rejects a malformed email", () => {
    for (const email of ["jonas", "jonas@", "@example.com", "jonas@example"]) {
      const issue = firstError({ email, password: "abcdef" });
      expect(issue?.message).toBe("Neteisingas el. pašto adresas.");
    }
  });

  it("rejects missing fields (form field absent → null)", () => {
    const result = authSchema.safeParse({ email: null, password: null });
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain("Įveskite el. pašto adresą.");
      expect(messages).toContain("Slaptažodis turi būti bent 6 simbolių ilgio.");
    }
  });
});
