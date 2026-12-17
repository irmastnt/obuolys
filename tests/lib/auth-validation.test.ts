import { describe, it, expect } from "vitest";
import { authSchema, emailSchema, isTokenHash, newPasswordSchema } from "@/lib/validation/auth";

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

describe("emailSchema", () => {
  it("accepts and trims a valid email", () => {
    expect(emailSchema.parse({ email: "  jonas@example.com " })).toEqual({
      email: "jonas@example.com",
    });
  });

  it("asks for an email when it is empty, whitespace-only or missing", () => {
    for (const email of ["", "   ", null]) {
      const result = emailSchema.safeParse({ email });
      expect(result.success).toBe(false);
      if (!result.success)
        expect(result.error.issues[0].message).toBe("Įveskite el. pašto adresą.");
    }
  });

  it("rejects a malformed email", () => {
    const result = emailSchema.safeParse({ email: "jonas@" });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues[0].message).toBe("Neteisingas el. pašto adresas.");
  });
});

describe("newPasswordSchema", () => {
  it("accepts two matching passwords of 6+ characters", () => {
    expect(
      newPasswordSchema.safeParse({ password: "abcdef", confirmPassword: "abcdef" }).success,
    ).toBe(true);
  });

  it("rejects a password shorter than 6 characters", () => {
    const result = newPasswordSchema.safeParse({ password: "abcde", confirmPassword: "abcde" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(["password"]);
      expect(result.error.issues[0].message).toBe("Slaptažodis turi būti bent 6 simbolių ilgio.");
    }
  });

  it("puts the mismatch error on confirmPassword", () => {
    const result = newPasswordSchema.safeParse({ password: "abcdef", confirmPassword: "abcdeg" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toHaveLength(1);
      expect(result.error.issues[0].path).toEqual(["confirmPassword"]);
      expect(result.error.issues[0].message).toBe("Slaptažodžiai nesutampa.");
    }
  });

  it("does not trim: a trailing space makes passwords differ", () => {
    expect(
      newPasswordSchema.safeParse({ password: "abcdef", confirmPassword: "abcdef " }).success,
    ).toBe(false);
  });

  it("rejects missing fields (form field absent → null)", () => {
    const result = newPasswordSchema.safeParse({ password: null, confirmPassword: null });
    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages).toContain("Slaptažodis turi būti bent 6 simbolių ilgio.");
      expect(messages).toContain("Slaptažodžiai nesutampa.");
    }
  });
});

describe("isTokenHash", () => {
  it("accepts Supabase token hashes with and without the pkce_ prefix", () => {
    expect(isTokenHash(`pkce_${"8a".repeat(28)}`)).toBe(true);
    expect(isTokenHash("52d02ea9fee06a021baa968f2dbcdba5df593ccc4a1e33996cefc5ed")).toBe(true);
  });

  it("rejects anything else", () => {
    for (const value of [
      "",
      "abc",
      "pkce_",
      "<script>",
      "ABCDEF1234567890",
      "a".repeat(129),
      7,
      null,
    ]) {
      expect(isTokenHash(value)).toBe(false);
    }
  });
});
