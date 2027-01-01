import { supabase } from "@/integrations/supabase/client";
import { identityFromUser, type AuthIdentity } from "./auth-identity";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function passwordChecks(password: string) {
  const checks = [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "A letter and a number", ok: /[A-Za-z]/.test(password) && /\d/.test(password) },
    { label: "Upper and lower case", ok: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: "A symbol", ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = checks.filter((check) => check.ok).length;
  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  return {
    checks,
    score,
    label: labels[score] ?? "Too weak",
    valid: checks[0]!.ok && checks[1]!.ok,
  };
}

/** Maps Supabase auth errors to clear, safe customer messages. */
export function friendlyAuthError(
  caught: unknown,
  fallback = "Something went wrong. Please try again.",
) {
  const err = caught as { message?: string; code?: string; status?: number } | null;
  const message = err?.message ?? "";
  const code = err?.code ?? "";
  if (/invalid login credentials/i.test(message) || code === "invalid_credentials") {
    return "Incorrect email or password. Check your details and try again.";
  }
  if (/email not confirmed/i.test(message) || code === "email_not_confirmed") {
    return "Your email address is not confirmed yet. Open the confirmation link we sent you, or resend it below.";
  }
  if (
    /user already registered|already been registered/i.test(message) ||
    code === "user_already_exists"
  ) {
    return "An account already exists for this email. Sign in instead, or reset your password.";
  }
  if (/failed to fetch|network|load failed|fetch failed/i.test(message)) {
    return "Network error. Check your internet connection and try again.";
  }
  if (/rate limit|too many/i.test(message) || err?.status === 429) {
    return "Too many attempts. Wait a moment and try again.";
  }
  if (/password should be at least|weak password|password is too short/i.test(message)) {
    return "Choose a stronger password with at least 8 characters, including a letter and a number.";
  }
  if (/missing oauth secret|unsupported provider|provider is not enabled/i.test(message)) {
    return "Google sign-in is not fully configured on this site yet. Use email and password below, or ask the site owner to add Google OAuth credentials in the authentication dashboard.";
  }
  if (/redirect/i.test(message)) {
    return "Google sign-in returned to an address this site is not allowed to use yet. Use email and password below.";
  }
  if (
    /expired|invalid.*token|otp_expired|invalid.*link/i.test(message) ||
    /otp_expired/i.test(code)
  ) {
    return "This link has expired or is invalid. Request a new one.";
  }
  if (/signup is disabled|signups? not allowed/i.test(message)) {
    return "New registrations are closed right now. Please contact support.";
  }
  return message && message.length < 160 && !/stack|sql|postgres|supabase/i.test(message)
    ? message
    : fallback;
}

/** Builds a profile username from the new three-step registration fields. */
export function buildUsername(fullName: string, email: string) {
  const fromEmail = email
    .split("@")[0]
    ?.toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");
  if (fromEmail && fromEmail.length >= 3) return fromEmail.slice(0, 40);
  const fromName = fullName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");
  if (fromName.length >= 3) return fromName.slice(0, 40);
  return `tfx.${Date.now().toString(36)}`.slice(0, 40);
}

/**
 * Extracts the local part of a WhatsApp number. Accepts pasted numbers that
 * still include the country dialing code or a leading trunk zero.
 */
export function normalizeLocalPhone(raw: string, dialCode: string) {
  const dialDigits = dialCode.replace(/\D/g, "");
  let digits = raw.replace(/\D/g, "");
  if (dialDigits) {
    if (digits.startsWith(`00${dialDigits}`)) digits = digits.slice(dialDigits.length + 2);
    else if (digits.startsWith(dialDigits) && digits.length > dialDigits.length + 6) {
      digits = digits.slice(dialDigits.length);
    }
  }
  return digits.replace(/^0+(?=\d)/, "");
}

export type SignInResult = { mfaRequired: boolean; identity?: AuthIdentity };

export async function signInWithEmail(email: string, password: string): Promise<SignInResult> {
  const result = await supabase.auth.signInWithPassword({ email, password });
  if (result.error) throw result.error;
  const identity = identityFromUser(result.data.user, { email });
  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.nextLevel === "aal2" && assurance.currentLevel !== "aal2") {
    return { mfaRequired: true, identity };
  }
  return { mfaRequired: false, identity };
}

/**
 * Starts Google OAuth. The authorize endpoint is probed first so a missing
 * provider secret shows a clear message in the form instead of a raw error page.
 */
export async function getGoogleAuthorizeUrl(): Promise<string> {
  const result = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth`,
      queryParams: { prompt: "select_account" },
      skipBrowserRedirect: true,
    },
  });
  if (result.error) throw result.error;
  const authorizeUrl = result.data.url;
  if (!authorizeUrl) throw new Error("Google sign-in could not start. Please try again.");

  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
  if (key) {
    // Check the provider first so a missing OAuth secret shows a clear message
    // in the form instead of sending the customer to a raw error page. If the
    // probe itself is blocked (for example by the network), fall back to the
    // normal redirect.
    let blockedDetail: string | null = null;
    try {
      const headers: Record<string, string> = { apikey: key };
      if (!key.startsWith("sb_")) headers["Authorization"] = `Bearer ${key}`;
      const probe = await fetch(authorizeUrl, { headers, redirect: "manual" });
      if (probe.type !== "opaqueredirect" && !probe.ok && probe.status >= 400) {
        let detail = "";
        try {
          const body = (await probe.json()) as { msg?: string; error_description?: string };
          detail = body.msg ?? body.error_description ?? "";
        } catch {
          /* non-JSON error body */
        }
        blockedDetail = detail || "Google sign-in failed";
      }
    } catch {
      blockedDetail = null;
    }
    if (blockedDetail) throw new Error(blockedDetail);
  }
  return authorizeUrl;
}

export type RegistrationAccountInput = {
  fullName: string;
  email: string;
  phone: string;
  currency: string;
  password: string;
  ref?: string | null;
};

export type RegistrationAccountResult =
  | { status: "signed-in"; email: string; identity: AuthIdentity }
  | { status: "confirmation"; email: string };

/**
 * Creates the Supabase auth user with the existing profile metadata keys
 * (display_name, username, phone, currency, language, ref). The database
 * trigger owns the profile and wallet rows; when email confirmation is off we
 * also sync the editable profile fields using the user's own RLS session.
 */
export async function registerAccount(
  input: RegistrationAccountInput,
): Promise<RegistrationAccountResult> {
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const username = buildUsername(fullName, email);
  const result = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth`,
      data: {
        display_name: fullName,
        username,
        phone: input.phone,
        currency: input.currency,
        language: "en",
        ref: input.ref ?? null,
      },
    },
  });
  if (result.error) throw result.error;

  const identities = result.data.user?.identities;
  if (!result.data.session && Array.isArray(identities) && identities.length === 0) {
    const exists = new Error("User already registered") as Error & { code?: string };
    exists.code = "user_already_exists";
    throw exists;
  }

  if (result.data.session && result.data.user) {
    // The trigger creates the profile; syncing here makes sure the details from
    // steps 1–2 are stored even if the trigger only reads a subset of metadata.
    try {
      await supabase
        .from("profiles")
        .update({
          display_name: fullName,
          username,
          phone: input.phone,
          currency: input.currency,
          updated_at: new Date().toISOString(),
        })
        .eq("id", result.data.user.id);
    } catch {
      /* profile trigger remains the source of truth if this optional sync fails */
    }
    return {
      status: "signed-in",
      email,
      identity: identityFromUser(result.data.user, { name: fullName, email }),
    };
  }

  return { status: "confirmation", email };
}

export async function resendConfirmationEmail(email: string) {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${window.location.origin}/auth` },
  });
  if (error) throw error;
}
