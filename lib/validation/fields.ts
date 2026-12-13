import { z } from "zod";

// Form fields arrive as strings (or null when absent). Required text: trimmed, not empty.
export function requiredText(message: string) {
  return z.string({ error: message }).trim().min(1, { error: message });
}

// Optional text: trimmed; empty, whitespace-only or missing becomes null.
function emptyToNull(value: unknown) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function optional<T extends z.ZodType>(schema: T) {
  return z.preprocess(emptyToNull, schema.nullable());
}

export const optionalText = optional(z.string());

export const EMAIL_INVALID = "Neteisingas el. pašto adresas.";
