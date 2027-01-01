/**
 * Display helpers for the post-authentication success screen. Identity values
 * come from the real authenticated session/profile — never hard-coded names.
 */

export type AuthIdentity = {
  name: string;
  email: string;
};

type UserLike = {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
};

const GENERIC_NAME = "Customer";

function cleanName(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

/** Picks the customer's real display name from profile or auth metadata. */
export function resolveDisplayName(user: UserLike | null | undefined, profileName?: string | null) {
  const meta = user?.user_metadata ?? {};
  const candidates = [
    profileName,
    meta["display_name"],
    meta["full_name"],
    meta["name"],
    typeof meta["username"] === "string" ? meta["username"] : undefined,
    typeof meta["preferred_username"] === "string" ? meta["preferred_username"] : undefined,
    user?.email ? String(user.email).split("@")[0] : undefined,
  ];
  for (const candidate of candidates) {
    const cleaned = cleanName(candidate);
    if (cleaned && cleaned.length <= 80) return cleaned;
  }
  return GENERIC_NAME;
}

/** Builds a safe identity for the success screen from a Supabase-like user. */
export function identityFromUser(
  user: UserLike | null | undefined,
  fallback?: Partial<AuthIdentity> & { profileName?: string | null },
): AuthIdentity {
  const email = cleanName(user?.email) || cleanName(fallback?.email);
  const name =
    cleanName(fallback?.name) &&
    cleanName(fallback?.name).toLowerCase() !== GENERIC_NAME.toLowerCase()
      ? cleanName(fallback?.name)
      : resolveDisplayName(user, fallback?.profileName);
  return { name, email };
}

/** Masks an email address for display, e.g. `j***@example.com`. */
export function maskEmail(email: string | null | undefined): string {
  const trimmed = cleanName(email);
  const at = trimmed.lastIndexOf("@");
  if (at <= 0 || at === trimmed.length - 1) return "";
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  const first = local.slice(0, 1);
  const stars = local.length <= 2 ? "*" : "***";
  return `${first}${stars}@${domain}`;
}
