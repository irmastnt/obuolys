// Pages a logged-out visitor may open. Everything else requires a session.
const PUBLIC_PATHS = ["/login", "/signup"];
export const HOME_PATH = "/deals";
export const LOGIN_PATH = "/login";

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

// Where proxy.ts should send the visitor, or null to let the request through (FR-3a).
// Targets are fixed internal paths: no user-supplied redirect URL is ever used.
export function authRedirectTarget(pathname: string, isLoggedIn: boolean): string | null {
  if (!isLoggedIn && !isPublic(pathname)) return LOGIN_PATH;
  if (isLoggedIn && isPublic(pathname)) return HOME_PATH;
  return null;
}
