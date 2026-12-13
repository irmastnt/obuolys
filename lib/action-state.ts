import type { ZodError } from "zod";
import { requireUser } from "@/lib/auth/require-user";

// What data Server Actions return to forms (useActionState) and delete dialogs.
export type ActionState = { error?: string; ok?: boolean };

export const SAVE_FAILED = "Nepavyko išsaugoti. Bandykite dar kartą.";
export const DELETE_FAILED = "Nepavyko ištrinti. Bandykite dar kartą.";

// requireUser() throws when nobody is signed in; actions return that message instead,
// so the form can show it.
export async function authenticate() {
  try {
    return await requireUser();
  } catch (error) {
    return { error: (error as Error).message };
  }
}

export function firstIssue(error: ZodError): ActionState {
  return { error: error.issues[0].message };
}
