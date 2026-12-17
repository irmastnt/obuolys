import { z } from "zod";
import { EMAIL_INVALID } from "./fields";

const EMAIL_REQUIRED = "Įveskite el. pašto adresą.";
const PASSWORD_TOO_SHORT = "Slaptažodis turi būti bent 6 simbolių ilgio.";
const PASSWORDS_DIFFER = "Slaptažodžiai nesutampa.";

const email = z
  .string({ error: EMAIL_REQUIRED })
  .trim()
  .min(1, { error: EMAIL_REQUIRED })
  .pipe(z.email({ error: EMAIL_INVALID }));

// Password is not trimmed: spaces are valid characters.
const password = z.string({ error: PASSWORD_TOO_SHORT }).min(6, { error: PASSWORD_TOO_SHORT });

export const emailSchema = z.object({ email });

export const authSchema = z.object({ email, password });

export type AuthInput = z.infer<typeof authSchema>;

export const newPasswordSchema = z
  .object({ password, confirmPassword: z.string({ error: PASSWORDS_DIFFER }) })
  .refine((data) => data.password === data.confirmPassword, {
    error: PASSWORDS_DIFFER,
    path: ["confirmPassword"],
  });

// Supabase email link token: lowercase hex, with a "pkce_" prefix when sent by the PKCE-flow server client.
const TOKEN_HASH = /^(pkce_)?[a-f0-9]{16,128}$/;

export function isTokenHash(value: unknown): value is string {
  return typeof value === "string" && TOKEN_HASH.test(value);
}
