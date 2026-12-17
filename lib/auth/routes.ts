// Pages a logged-out visitor may open. Everything else requires a session.
const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password"];
// Pages open to everyone, logged in or not (exact match only): the email link handler.
const OPEN_PATHS = ["/auth/confirm"];
export const HOME_PATH = "/deals";
export const LOGIN_PATH = "/login";
export const FORGOT_PATH = "/forgot-password";
export const LINK_EXPIRED_PATH = `${FORGOT_PATH}?expired=1`;
// Protected on purpose: the recovery link creates a session first, then lands here.
export const RESET_PASSWORD_PATH = "/reset-password";

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

// Where proxy.ts should send the visitor, or null to let the request through (FR-3a).
// Targets are fixed internal paths: no user-supplied redirect URL is ever used.
export function authRedirectTarget(pathname: string, isLoggedIn: boolean): string | null {
  if (OPEN_PATHS.includes(pathname)) return null;
  if (!isLoggedIn && !isPublic(pathname)) return LOGIN_PATH;
  if (isLoggedIn && isPublic(pathname)) return HOME_PATH;
  return null;
}
