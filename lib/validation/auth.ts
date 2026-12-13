import { z } from "zod";
import { EMAIL_INVALID } from "./fields";

const EMAIL_REQUIRED = "Įveskite el. pašto adresą.";
const PASSWORD_TOO_SHORT = "Slaptažodis turi būti bent 6 simbolių ilgio.";

export const authSchema = z.object({
  email: z
    .string({ error: EMAIL_REQUIRED })
    .trim()
    .min(1, { error: EMAIL_REQUIRED })
    .pipe(z.email({ error: EMAIL_INVALID })),
  // Password is not trimmed: spaces are valid characters.
  password: z.string({ error: PASSWORD_TOO_SHORT }).min(6, { error: PASSWORD_TOO_SHORT }),
});

export type AuthInput = z.infer<typeof authSchema>;
