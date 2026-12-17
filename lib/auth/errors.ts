// Supabase Auth error codes → Lithuanian texts shown to the user.
const WRONG_CREDENTIALS = "Neteisingas el. pašto adresas arba slaptažodis.";
const EMAIL_TAKEN = "Šis el. pašto adresas jau užregistruotas.";
const SHORT_PASSWORD = "Slaptažodis per trumpas. Jis turi būti bent 6 simbolių ilgio.";
const UNCONFIRMED = "El. pašto adresas dar nepatvirtintas. Paspauskite nuorodą laiške ir prisijunkite.";
const SAME_PASSWORD = "Naujas slaptažodis turi skirtis nuo senojo.";
export const GENERIC = "Įvyko klaida. Bandykite dar kartą.";

const BY_CODE: Record<string, string> = {
  invalid_credentials: WRONG_CREDENTIALS,
  user_already_exists: EMAIL_TAKEN,
  email_exists: EMAIL_TAKEN,
  weak_password: SHORT_PASSWORD,
  email_not_confirmed: UNCONFIRMED,
  same_password: SAME_PASSWORD,
};

// Fallback for errors without a code (older Auth servers).
const BY_MESSAGE: Record<string, string> = {
  "Invalid login credentials": WRONG_CREDENTIALS,
  "User already registered": EMAIL_TAKEN,
  "Email not confirmed": UNCONFIRMED,
};

export function authErrorMessage(error: { code?: string; message?: string }): string {
  return (
    (error.code && BY_CODE[error.code]) ||
    (error.message && BY_MESSAGE[error.message]) ||
    GENERIC
  );
}
