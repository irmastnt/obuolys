"use server";

import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth/errors";
import { HOME_PATH, LOGIN_PATH } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";
import { authSchema, type AuthInput } from "@/lib/validation/auth";

// error: shown in red; message: neutral information (e.g. confirm your email).
export type AuthState = { error?: string; message?: string };

const CONFIRM_EMAIL = "Paskyra sukurta. Patvirtinkite el. pašto adresą ir prisijunkite.";

function parseForm(formData: FormData): { data: AuthInput } | { error: string } {
  const parsed = authSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  return parsed.success ? { data: parsed.data } : { error: parsed.error.issues[0].message };
}

// signIn / signUp run before a user exists, so they cannot call requireUser().
export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const input = parseForm(formData);
  if ("error" in input) return { error: input.error };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) return { error: authErrorMessage(error) };

  redirect(HOME_PATH);
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const input = parseForm(formData);
  if ("error" in input) return { error: input.error };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp(input.data);
  if (error) return { error: authErrorMessage(error) };
  // With email confirmation enabled Supabase returns no session yet.
  if (!data.session) return { message: CONFIRM_EMAIL };

  redirect(HOME_PATH);
}

// Signing out is allowed even with an expired session, so no requireUser() here.
export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(LOGIN_PATH);
}
