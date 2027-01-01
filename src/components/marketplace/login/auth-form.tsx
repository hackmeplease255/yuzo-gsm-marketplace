import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Loader2,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "./session";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/marketplace/other-features/logo";
import { MfaChallenge } from "./mfa-challenge";
import { AuthExperience } from "./auth-experience";
import { currentAuthDestination } from "./redirect";

type AuthMode = "login" | "register" | "forgot" | "reset";

type AuthFormProps = {
  mode: AuthMode;
  presentation?: "page" | "modal";
  onModeChange?: (mode: "login" | "register") => void;
  onSuccess?: () => void;
  onClose?: () => void;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="google-mark">
      <path
        fill="#4285F4"
        d="M21.6 12.23c0-.68-.06-1.36-.18-2.02H12v3.82h5.38a4.6 4.6 0 0 1-2 3.02v2.48h3.23c1.9-1.74 2.99-4.31 2.99-7.3Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.98-.9 6.63-2.43l-3.24-2.48c-.9.6-2.05.96-3.39.96-2.61 0-4.82-1.76-5.61-4.13H3.06v2.56A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.39 13.92A6 6 0 0 1 6.07 12c0-.67.12-1.32.31-1.92V7.52H3.06A10 10 0 0 0 2 12c0 1.61.39 3.14 1.06 4.48l3.33-2.56Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.95c1.47 0 2.79.51 3.83 1.5l2.87-2.87A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.94 5.52l3.33 2.56C7.18 7.7 9.39 5.95 12 5.95Z"
      />
    </svg>
  );
}

function passwordChecks(password: string) {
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
function friendlyAuthError(caught: unknown, fallback = "Something went wrong. Please try again.") {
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

/**
 * Public entry point kept for existing route and component imports. The
 * redesigned login and registration flows live in AuthExperience; the legacy
 * layout remains for the forgot-password and reset-password screens, which
 * still depend on its recovery-link validation.
 */
export function AuthForm(props: AuthFormProps) {
  if (props.mode === "login" || props.mode === "register") {
    return (
      <AuthExperience
        mode={props.mode}
        presentation={props.presentation ?? "page"}
        open
        onModeChange={props.onModeChange}
        onSuccess={props.onSuccess}
        onClose={props.onClose}
      />
    );
  }
  return <PasswordRecoveryForm {...props} />;
}

function PasswordRecoveryForm({
  mode,
  presentation = "page",
  onModeChange,
  onSuccess,
  onClose,
}: AuthFormProps) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [mfaNeeded, setMfaNeeded] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [confirmationResent, setConfirmationResent] = useState(false);
  const [recoveryState, setRecoveryState] = useState<"checking" | "valid" | "invalid">(
    mode === "reset" ? "checking" : "invalid",
  );
  const signingInRef = useRef(false);
  const navigate = useNavigate();
  const { user, ready, recovery, clearRecovery } = useSession();
  const modal = presentation === "modal";
  const strength = useMemo(() => passwordChecks(password), [password]);

  // Restore a "password updated" confirmation after reset redirects to login,
  // and surface errors returned by an OAuth provider callback.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (mode === "login" && new URLSearchParams(window.location.search).get("reset") === "1") {
      setMessage("Your password was updated. Sign in with your new password.");
    }
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    const rawError =
      url.searchParams.get("error_description") ||
      url.searchParams.get("error") ||
      hash.get("error_description") ||
      hash.get("error");
    if (rawError) {
      if (/access_denied|cancel|denied/i.test(rawError)) {
        setError("Google sign-in was cancelled. You can try again or use your email and password.");
      } else {
        setError(friendlyAuthError(new Error(rawError)));
      }
      const errorKeys = ["error", "error_description", "error_code", "error_uri", "state"];
      for (const key of errorKeys) url.searchParams.delete(key);
      const cleanHash = new URLSearchParams();
      for (const [key, value] of hash) if (!errorKeys.includes(key)) cleanHash.set(key, value);
      url.hash = cleanHash.toString();
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
  }, [mode]);

  useEffect(() => {
    setError("");
    setMessage("");
    setShowPassword(false);
    setPassword("");
    setPendingEmail("");
    setConfirmationResent(false);
    setMfaNeeded(false);
  }, [mode]);

  // Validate the recovery link before showing the new-password form.
  useEffect(() => {
    if (mode !== "reset" || typeof window === "undefined") return;
    let active = true;
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    const callbackError =
      hash.get("error_description") ||
      hash.get("error") ||
      url.searchParams.get("error_description") ||
      url.searchParams.get("error");
    const callbackErrorCode = hash.get("error_code") || url.searchParams.get("error_code");
    if (callbackError || callbackErrorCode) {
      setRecoveryState("invalid");
      setError(
        callbackErrorCode === "otp_expired" || /expired/i.test(callbackError ?? "")
          ? "This recovery link has expired. Request a new reset link."
          : friendlyAuthError(new Error(callbackError ?? ""), "This recovery link is invalid."),
      );
      return;
    }
    if (recovery) {
      setRecoveryState("valid");
      return;
    }
    // Wait for Supabase to process the recovery link, then require a real session.
    const timer = window.setTimeout(async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      setRecoveryState(data.session ? "valid" : "invalid");
    }, 450);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && active) setRecoveryState("valid");
    });
    return () => {
      active = false;
      window.clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [mode, recovery]);

  // Send signed-in customers straight to their dashboard.
  useEffect(() => {
    if (!ready || !user || signingInRef.current) return;
    if (mode === "login" || mode === "register") {
      if (modal) onSuccess?.();
      else void navigate({ href: currentAuthDestination(), replace: true });
    }
  }, [ready, user, mode, modal, navigate, onSuccess]);

  const title = {
    login: modal ? "Customer Login" : "Welcome back",
    register: modal ? "Create Account" : "Create your account",
    forgot: "Forgot your password?",
    reset: "Set a new password",
  }[mode];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || signingInRef.current) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "")
      .trim()
      .toLowerCase();
    const passwordValue = String(form.get("password") ?? "");
    const confirmValue = String(form.get("confirmPassword") ?? "");

    if (mode !== "reset") {
      if (!email) {
        setError("Enter your email address.");
        return;
      }
      if (!EMAIL_PATTERN.test(email)) {
        setError("Enter a valid email address, for example name@example.com.");
        return;
      }
    }
    if (mode === "login") {
      if (!passwordValue) {
        setError("Enter your password.");
        return;
      }
    }
    if (mode === "register") {
      if (!String(form.get("name") ?? "").trim()) {
        setError("Enter your full name.");
        return;
      }
      if (String(form.get("username") ?? "").trim().length < 3) {
        setError("Choose a username with at least 3 characters.");
        return;
      }
    }
    if (mode === "register" || mode === "reset") {
      if (!passwordValue) {
        setError("Enter a password.");
        return;
      }
      if (!strength.valid) {
        setError("Choose a password with at least 8 characters, including a letter and a number.");
        return;
      }
      if (passwordValue !== confirmValue) {
        setError("Passwords do not match. Type the same password in both fields.");
        return;
      }
    }
    if (mode === "register" && !form.get("terms")) {
      setError("Accept the Terms of Service and Privacy Policy to create an account.");
      return;
    }

    signingInRef.current = true;
    setBusy(true);
    try {
      if (mode === "register") {
        const ref = new URLSearchParams(window.location.search).get("ref");
        const result = await supabase.auth.signUp({
          email,
          password: passwordValue,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: {
              display_name: String(form.get("name") ?? "").trim(),
              username: String(form.get("username") ?? "").trim(),
              ref,
            },
          },
        });
        if (result.error) throw result.error;
        const identities = result.data.user?.identities;
        if (!result.data.session && Array.isArray(identities) && identities.length === 0) {
          setError(
            "An account already exists for this email. Sign in instead, or reset your password.",
          );
          return;
        }
        if (result.data.session) {
          toast.success("Account created. You are signed in.");
          onSuccess?.();
          await navigate({ href: currentAuthDestination(), replace: true });
          return;
        }
        setPendingEmail(email);
        setConfirmationResent(false);
        setMessage(`We sent a confirmation link to ${email}. Open it to activate your account.`);
        toast.success("Account created. Check your email to confirm it.");
      } else if (mode === "login") {
        const result = await supabase.auth.signInWithPassword({
          email,
          password: passwordValue,
        });
        if (result.error) throw result.error;
        const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (assurance?.nextLevel === "aal2" && assurance.currentLevel !== "aal2") {
          setMfaNeeded(true);
          return;
        }
        toast.success("Signed in successfully.");
        onSuccess?.();
        await navigate({ href: currentAuthDestination(), replace: true });
      } else if (mode === "forgot") {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (result.error) throw result.error;
        setMessage(
          `If an account exists for ${email}, we sent a password reset link. Open the link in the email to choose a new password.`,
        );
      } else {
        if (recoveryState !== "valid") {
          throw new Error("Open the password recovery link from your email.");
        }
        const result = await supabase.auth.updateUser({ password: passwordValue });
        if (result.error) throw result.error;
        clearRecovery();
        await supabase.auth.signOut();
        toast.success("Password updated. Sign in with your new password.");
        window.location.replace("/auth?reset=1");
      }
    } catch (caught) {
      setError(friendlyAuthError(caught));
    } finally {
      signingInRef.current = false;
      setBusy(false);
    }
  }

  async function googleSignIn() {
    if (busy || signingInRef.current) return;
    signingInRef.current = true;
    setBusy(true);
    setError("");
    try {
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

      // Check the provider first so a missing OAuth secret shows a clear message
      // in the form instead of sending the customer to a raw error page.
      const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
      let proceed = true;
      if (key) {
        try {
          const headers: Record<string, string> = { apikey: key };
          if (!key.startsWith("sb_")) headers["Authorization"] = `Bearer ${key}`;
          const probe = await fetch(authorizeUrl, { headers, redirect: "manual" });
          if (probe.type === "opaqueredirect" || probe.ok) {
            proceed = true;
          } else if (probe.status >= 400) {
            let detail = "";
            try {
              const body = (await probe.json()) as { msg?: string; error_description?: string };
              detail = body.msg ?? body.error_description ?? "";
            } catch {
              /* non-JSON error body */
            }
            setError(friendlyAuthError(new Error(detail || "Google sign-in failed")));
            proceed = false;
          }
        } catch {
          // Probe blocked (for example by the network): fall back to the normal redirect.
          proceed = true;
        }
      }
      if (!proceed) {
        setBusy(false);
        signingInRef.current = false;
        return;
      }
      // On success the browser navigates to Google; keep the button busy.
      window.location.assign(authorizeUrl);
    } catch (caught) {
      setError(friendlyAuthError(caught));
      setBusy(false);
      signingInRef.current = false;
    }
  }

  async function resendConfirmation() {
    if (!pendingEmail || busy) return;
    setBusy(true);
    setError("");
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: pendingEmail,
      options: { emailRedirectTo: `${window.location.origin}/auth` },
    });
    setBusy(false);
    if (resendError) {
      setError(friendlyAuthError(resendError));
      return;
    }
    setConfirmationResent(true);
    setMessage(`A fresh confirmation link is on its way to ${pendingEmail}.`);
    toast.success("Confirmation email sent again.");
  }

  function switchMode(next: "login" | "register") {
    if (onModeChange) onModeChange(next);
  }

  if (mfaNeeded) {
    return (
      <div className={modal ? "" : "auth-wrap"}>
        <div className={`auth-form ${modal ? "auth-form-modal" : ""}`}>
          <MfaChallenge
            onVerified={() => {
              setMfaNeeded(false);
              toast.success("Signed in successfully.");
              onSuccess?.();
              void navigate({ href: currentAuthDestination(), replace: true });
            }}
            onCancel={() => {
              setMfaNeeded(false);
              setError("");
            }}
          />
        </div>
      </div>
    );
  }

  const resetBlocked = mode === "reset" && recoveryState !== "valid";

  const formContent = (
    <div className={`auth-form ${modal ? "auth-form-modal" : ""}`}>
      {!modal && <p className="section-eyebrow">YOUR GSM SERVICES. FASTER.</p>}
      <h2>{title}</h2>
      <p className="auth-subtitle">
        {mode === "register"
          ? "Create one account for orders, top-ups and GSM services."
          : mode === "login"
            ? "Access your wallet, orders, top-ups and GSM services."
            : mode === "forgot"
              ? "We will send a secure recovery link to your email."
              : "Choose a new password for your account."}
      </p>

      {message ? (
        <div className="notice auth-message">
          <Mail className="mb-3" />
          {message}
          {pendingEmail && (
            <p className="auth-message-hint">
              Didn&apos;t receive it? Check your spam folder, or send it again.
            </p>
          )}
          <div className="auth-message-actions">
            {pendingEmail && (
              <Button
                type="button"
                variant="outline"
                disabled={busy || confirmationResent}
                onClick={() => void resendConfirmation()}
              >
                {confirmationResent ? "Email sent again" : "Resend confirmation email"}
              </Button>
            )}
            {onModeChange ? (
              <Button type="button" onClick={() => switchMode("login")}>
                Back to sign in
              </Button>
            ) : (
              <Button asChild>
                <Link to="/auth">Back to sign in</Link>
              </Button>
            )}
          </div>
        </div>
      ) : resetBlocked ? (
        <div className="notice auth-message" role="alert">
          <LockKeyhole className="mb-3" />
          {error ||
            (recoveryState === "checking"
              ? "Checking your recovery link…"
              : "This password reset link is invalid or has expired. Request a new link to continue.")}
          {recoveryState !== "checking" && (
            <div className="auth-message-actions">
              <Button asChild>
                <Link to="/forgot-password">Request a new reset link</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/auth">Back to sign in</Link>
              </Button>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={submit} noValidate aria-busy={busy}>
          {mode === "register" && (
            <div className="auth-name-grid">
              <div className="field">
                <label htmlFor={modal ? "modal-name" : "name"}>Full name</label>
                <div className="auth-input">
                  <UserRound />
                  <input
                    name="name"
                    id={modal ? "modal-name" : "name"}
                    required
                    autoComplete="name"
                    placeholder="Your full name"
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor={modal ? "modal-username" : "username"}>Username</label>
                <div className="auth-input">
                  <UserRound />
                  <input
                    name="username"
                    id={modal ? "modal-username" : "username"}
                    required
                    minLength={3}
                    maxLength={40}
                    autoComplete="nickname"
                    placeholder="Your username"
                  />
                </div>
              </div>
            </div>
          )}

          {mode !== "reset" && (
            <div className="field">
              <label htmlFor={modal ? "modal-email" : "email"}>Email</label>
              <div className="auth-input">
                <Mail />
                <input
                  type="email"
                  name="email"
                  id={modal ? "modal-email" : "email"}
                  required
                  autoComplete="email"
                  inputMode="email"
                  placeholder="name@example.com"
                />
              </div>
            </div>
          )}

          {mode !== "forgot" && (
            <div className="field">
              <div className="auth-label-row">
                <label htmlFor={modal ? "modal-password" : "password"}>
                  {mode === "reset" ? "New password" : "Password"}
                </label>
                {mode === "login" && (
                  <Link className="auth-forgot" to="/forgot-password" onClick={() => onClose?.()}>
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="auth-input">
                <LockKeyhole />
                <input
                  type={showPassword ? "text" : "password"}
                  id={modal ? "modal-password" : "password"}
                  name="password"
                  required
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  placeholder={mode === "reset" ? "Your new password" : "Your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>
          )}

          {(mode === "register" || mode === "reset") && (
            <>
              <div className="pw-strength" aria-live="polite">
                <div className="pw-strength-top">
                  <div className="pw-bars" aria-hidden="true">
                    {[0, 1, 2, 3].map((index) => (
                      <i
                        key={index}
                        className={index < strength.score ? `is-on s${strength.score}` : ""}
                      />
                    ))}
                  </div>
                  <span>{password ? strength.label : "Password strength"}</span>
                </div>
                <ul>
                  {strength.checks.map((check) => (
                    <li key={check.label} className={check.ok ? "is-ok" : ""}>
                      <Check aria-hidden="true" />
                      {check.label}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="field">
                <label htmlFor={modal ? "modal-confirm-password" : "confirm-password"}>
                  Confirm {mode === "reset" ? "new password" : "password"}
                </label>
                <div className="auth-input">
                  <LockKeyhole />
                  <input
                    type={showPassword ? "text" : "password"}
                    id={modal ? "modal-confirm-password" : "confirm-password"}
                    name="confirmPassword"
                    required
                    autoComplete="new-password"
                    placeholder="Type your password again"
                  />
                </div>
              </div>
            </>
          )}

          {error && (
            <p className="error-message mb-4" role="alert">
              {error}
            </p>
          )}
          {error && pendingEmail && mode === "login" && /not confirmed/i.test(error) && (
            <Button
              type="button"
              variant="outline"
              className="auth-resend mb-4"
              disabled={busy || confirmationResent}
              onClick={() => void resendConfirmation()}
            >
              {confirmationResent ? "Email sent again" : "Resend confirmation email"}
            </Button>
          )}

          {mode === "register" && (
            <label className="auth-terms">
              <input type="checkbox" name="terms" required />
              <span>
                I agree to the{" "}
                <Link to="/legal/$policy" params={{ policy: "terms" }}>
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link to="/legal/$policy" params={{ policy: "privacy" }}>
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          )}

          <Button className="auth-submit" disabled={busy} type="submit" aria-busy={busy}>
            {busy
              ? mode === "login"
                ? "Signing in…"
                : mode === "register"
                  ? "Creating account…"
                  : mode === "forgot"
                    ? "Sending…"
                    : "Updating…"
              : mode === "login"
                ? "Login"
                : mode === "register"
                  ? "Create account"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Update password"}
            {busy ? <Loader2 className="animate-spin" /> : <ArrowRight />}
          </Button>
          {(mode === "forgot" || mode === "reset") && !onModeChange && (
            <p className="auth-footer">
              <Link className="text-link" to="/auth">
                Back to sign in
              </Link>
            </p>
          )}
        </form>
      )}

      {(mode === "login" || mode === "register") && !message && (
        <>
          <div className="auth-divider">
            <span>OR</span>
          </div>
          <Button
            type="button"
            variant="outline"
            className="auth-google"
            disabled={busy}
            onClick={() => void googleSignIn()}
          >
            <GoogleMark /> Continue with Google
          </Button>
          {mode === "login" ? (
            onModeChange ? (
              <Button
                type="button"
                variant="outline"
                className="auth-switch"
                onClick={() => switchMode("register")}
              >
                Create account
              </Button>
            ) : (
              <Button asChild variant="outline" className="auth-switch">
                <Link to="/register">Create account</Link>
              </Button>
            )
          ) : (
            <p className="auth-footer">
              Already have an account?{" "}
              {onModeChange ? (
                <button
                  type="button"
                  className="auth-text-button"
                  onClick={() => switchMode("login")}
                >
                  Sign in
                </button>
              ) : (
                <Link className="text-primary font-semibold" to="/auth">
                  Sign in
                </Link>
              )}
            </p>
          )}
          {mode === "login" && (
            <Link
              to="/admin/login"
              className="auth-admin-link"
              onClick={() => onClose?.()}
              aria-label="Sign in as Administrator — open the restricted administrator console"
            >
              <span className="auth-admin-icon" aria-hidden="true">
                <ShieldCheck />
              </span>
              <span className="auth-admin-copy">
                <strong>Sign in as Administrator</strong>
                <em>Restricted console for site administrators</em>
              </span>
              <ArrowRight className="auth-admin-arrow" aria-hidden="true" />
            </Link>
          )}
        </>
      )}

      {!modal && mode === "login" && (
        <p className="auth-footer">
          <Link className="text-link" to="/demo">
            Explore the demo account →
          </Link>
        </p>
      )}
    </div>
  );

  if (modal) return formContent;

  return (
    <div className="auth-wrap">
      <div className="auth-brand">
        <Logo />
        <h1>
          Your next GSM solution.
          <br />
          <span>Just a few clicks away.</span>
        </h1>
        <p>
          One account for professional unlocking services, software licenses, GSM tools and
          firmware.
        </p>
        <div className="hero-proof">
          <span>
            <ShieldCheck /> Secure account
          </span>
          <span>
            <ArrowRight /> Faster results
          </span>
        </div>
      </div>
      {formContent}
    </div>
  );
}
