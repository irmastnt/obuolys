"use server";

import { redirect } from "next/navigation";
import { authErrorMessage, GENERIC } from "@/lib/auth/errors";
import { requireUser } from "@/lib/auth/require-user";
import { HOME_PATH, LINK_EXPIRED_PATH, LOGIN_PATH, RESET_PASSWORD_PATH } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";
import {
  authSchema,
  emailSchema,
  isTokenHash,
  newPasswordSchema,
  type AuthInput,
} from "@/lib/validation/auth";

// error: shown in red; message: neutral information (e.g. confirm your email).
export type AuthState = { error?: string; message?: string };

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
  // With email confirmation enabled Supabase returns no session yet: the login page asks to confirm it.
  if (!data.session) redirect(`${LOGIN_PATH}?registered=1`);

  redirect(HOME_PATH);
}

// Signing out is allowed even with an expired session, so no requireUser() here.
export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(LOGIN_PATH);
}

// Same text whether or not the account exists, so the page never reveals who is registered (G-2).
const RESET_SENT =
  "Jei šiuo adresu yra paskyra, išsiuntėme laišką slaptažodžiui atkurti. Patikrinkite el. paštą.";

// Runs while logged out (like signIn), so no requireUser() here.
export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  // No redirectTo: the email template builds the link from Supabase site_url, not from request headers.
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email);
  // The rate limit only hits existing addresses, so it must look like success too.
  // status 429 covers Auth servers that send no error code.
  const rateLimited = error?.code === "over_email_send_rate_limit" || error?.status === 429;
  if (error && !rateLimited) return { error: GENERIC };

  return { message: RESET_SENT };
}

// Runs from the "Tęsti" button on /auth/confirm (POST), never on opening the email link (GET),
// so link scanners cannot use the one-time token. Logged out by design: no requireUser().
// Targets are fixed: no `next` value is read from the form.
export async function confirmRecovery(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const tokenHash = formData.get("token_hash");
  if (!isTokenHash(tokenHash)) redirect(LINK_EXPIRED_PATH);

  const supabase = await createClient();
  // On success the server client writes the session cookies, which redirect() sends along.
  const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
  if (error) redirect(LINK_EXPIRED_PATH);

  redirect(RESET_PASSWORD_PATH);
}

// The notice keys are read by components/app/notice-toast.tsx (fixed texts only).
const PASSWORD_CHANGED_PATH = `${HOME_PATH}?notice=password-changed`;
const SESSIONS_KEPT_PATH = `${HOME_PATH}?notice=password-changed-sessions-kept`;

// Session first (requireUser), as in every data action. Without one the recovery link has
// run out, so the user is sent to ask for a new one.
export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  let session: Awaited<ReturnType<typeof requireUser>> | null = null;
  try {
    session = await requireUser();
  } catch {
    // Left empty on purpose: redirect() throws too, so it must run outside this try.
  }
  if (!session) redirect(LINK_EXPIRED_PATH);

  const parsed = newPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error } = await session.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: authErrorMessage(error) };
  // A reset often means someone else got in: end every other session of this account.
  // The password is already changed either way, so a failure only changes the message.
  const { error: signOutError } = await session.supabase.auth.signOut({ scope: "others" });

  redirect(signOutError ? SESSIONS_KEPT_PATH : PASSWORD_CHANGED_PATH);
}
