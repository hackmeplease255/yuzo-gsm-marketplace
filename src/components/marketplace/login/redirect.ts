/**
 * Safe post-authentication redirect helpers.
 *
 * Customers land on the marketplace after signing in unless they arrived with
 * a legitimate in-app `returnTo` destination (for example a service page after
 * pressing an order button). Only same-origin application paths are accepted;
 * absolute URLs, protocol-relative URLs, auth/admin/api paths and unknown
 * locations fall back to the marketplace landing page.
 */

export const DEFAULT_AUTH_DESTINATION = "/";

const AUTH_ENTRY_PATHS = ["/auth", "/register", "/forgot-password", "/reset-password"];
const BLOCKED_PREFIXES = ["/admin", "/api", "/login", "/logout", "/signout"];
const ALLOWED_PREFIXES = [
  "/dashboard",
  "/orders",
  "/wallet",
  "/transactions",
  "/profile",
  "/invoices",
  "/referral",
  "/reseller-api",
  "/assistant",
  "/support",
  "/imei",
  "/licenses",
  "/rental",
  "/services",
  "/icloud-checker",
  "/demo",
];

const MAX_RETURN_TO_LENGTH = 2048;
const RETURN_TO_ORIGIN = "https://techfix.invalid";

const OAUTH_INTENT_KEY = "tfx.auth.oauth-intent.v1";
const OAUTH_INTENT_TTL_MS = 15 * 60 * 1000;

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Accepts only same-origin, in-app path destinations and returns a normalized
 * `pathname + search + hash` string, or `null` when the value is unsafe.
 */
export function validateReturnTo(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw || raw.length > MAX_RETURN_TO_LENGTH) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  // Reject backslashes and control characters which some browsers normalize
  // into protocol-relative URLs.
  for (let index = 0; index < raw.length; index += 1) {
    const code = raw.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f || raw[index] === "\\") return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(raw, RETURN_TO_ORIGIN);
  } catch {
    return null;
  }
  if (parsed.origin !== RETURN_TO_ORIGIN) return null;
  if (parsed.username || parsed.password) return null;

  const pathname = parsed.pathname;
  if (!pathname.startsWith("/") || pathname.startsWith("//")) return null;
  const lower = pathname.toLowerCase();

  if (AUTH_ENTRY_PATHS.some((path) => matchesPrefix(lower, path))) return null;
  if (BLOCKED_PREFIXES.some((prefix) => matchesPrefix(lower, prefix))) return null;
  const allowed =
    pathname === "/" || ALLOWED_PREFIXES.some((prefix) => matchesPrefix(lower, prefix));
  if (!allowed) return null;

  return `${pathname}${parsed.search}${parsed.hash}`;
}

/** Resolves a raw `returnTo` value to a safe in-app destination. */
export function resolveAuthDestination(returnTo?: unknown): string {
  return validateReturnTo(returnTo) ?? DEFAULT_AUTH_DESTINATION;
}

/** Builds a login/register URL that preserves a validated `returnTo`. */
export function buildAuthHref(mode: "login" | "register", returnTo?: unknown): string {
  const base = mode === "register" ? "/register" : "/auth";
  const safe = validateReturnTo(returnTo);
  if (!safe || safe === DEFAULT_AUTH_DESTINATION) return base;
  return `${base}?returnTo=${encodeURIComponent(safe)}`;
}

/** Reads the raw `returnTo` query parameter from the current browser URL. */
export function readReturnToFromLocation(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return new URLSearchParams(window.location.search).get("returnTo");
  } catch {
    return null;
  }
}

/** Validated destination from the current browser URL, or `null` if absent/invalid. */
export function readValidatedReturnTo(): string | null {
  return validateReturnTo(readReturnToFromLocation());
}

/** Destination that should be used for the current browser URL. */
export function currentAuthDestination(): string {
  return resolveAuthDestination(readReturnToFromLocation());
}

/**
 * Captures the path + query of the current page (for example a service page)
 * when it is safe to return to after authentication.
 */
export function currentPageReturnTo(): string | null {
  if (typeof window === "undefined") return null;
  const { pathname, search } = window.location;
  return validateReturnTo(`${pathname}${search}`);
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * Remembers a pending Google OAuth attempt so the auth page can distinguish a
 * provider redirect from ordinary session restoration and return the customer
 * to their intended page. The destination is validated before storage.
 */
export function rememberOAuthIntent(returnTo?: unknown, now = Date.now()) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(
      OAUTH_INTENT_KEY,
      JSON.stringify({
        returnTo: resolveAuthDestination(returnTo),
        startedAt: now,
      }),
    );
  } catch {
    /* storage can be unavailable in private browsing; OAuth still works */
  }
}

export function clearOAuthIntent() {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(OAUTH_INTENT_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Returns the pending OAuth intent exactly once. Expired or malformed markers
 * are discarded and yield `null`.
 */
export function consumeOAuthIntent(now = Date.now()): { returnTo: string } | null {
  const storage = getStorage();
  if (!storage) return null;
  let raw: string | null = null;
  try {
    raw = storage.getItem(OAUTH_INTENT_KEY);
    if (raw !== null) storage.removeItem(OAUTH_INTENT_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { returnTo?: unknown; startedAt?: unknown };
    if (typeof parsed.startedAt !== "number") return null;
    if (!Number.isFinite(parsed.startedAt)) return null;
    if (now - parsed.startedAt > OAUTH_INTENT_TTL_MS || parsed.startedAt - now > 60_000) {
      return null;
    }
    return { returnTo: resolveAuthDestination(parsed.returnTo) };
  } catch {
    return null;
  }
}
