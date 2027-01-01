import { useId, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Loader2, Mail, ShieldCheck, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { AuthFormField } from "../components/AuthFormField";
import { GoogleMark } from "../components/GoogleMark";
import { RevealButton } from "../components/RevealButton";
import type { AuthEntryMode, AuthFieldErrors, AuthPresentation } from "../types";
import type { AuthIdentity } from "../../auth-identity";
import { clearOAuthIntent, rememberOAuthIntent, validateReturnTo } from "../../redirect";
import {
  EMAIL_PATTERN,
  friendlyAuthError,
  getGoogleAuthorizeUrl,
  resendConfirmationEmail,
  signInWithEmail,
} from "../../auth-service";
import styles from "../styles/AuthExperience.module.css";

export type LoginFormProps = {
  presentation?: AuthPresentation | undefined;
  notice?: string | undefined;
  callbackError?: string | undefined;
  /** Validated in-app destination to restore after authentication/OAuth. */
  returnTo?: string | null | undefined;
  onSwitchMode: (mode: AuthEntryMode) => void;
  onClose?: (() => void) | undefined;
  /** Called when the customer is signed in and no MFA step is required. */
  onAuthenticated: (identity?: AuthIdentity) => void;
  /** Called when Supabase reports that a TOTP challenge is required. */
  onMfaRequired: (identity?: AuthIdentity) => void;
};

type BusyAction = "login" | "google" | "resend" | null;

function validateEmail(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email address.";
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Enter a valid email address, for example name@example.com.";
  }
  return "";
}

function validatePassword(value: string) {
  if (!value) return "Enter your password.";
  return "";
}

/**
 * Two-panel login form: email + password with show/hide, forgot-password link,
 * Google OAuth and a link to create an account. All Supabase behaviour is
 * shared with the legacy form through auth-service.ts.
 */
export function LoginForm({
  presentation = "page",
  notice,
  callbackError,
  returnTo,
  onSwitchMode,
  onClose,
  onAuthenticated,
  onMfaRequired,
}: LoginFormProps) {
  const baseId = `ae-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const safeReturnTo = validateReturnTo(returnTo);
  const registerSearch = safeReturnTo && safeReturnTo !== "/" ? { returnTo: safeReturnTo } : {};
  const emailId = `${baseId}-email`;
  const passwordId = `${baseId}-password`;
  const Heading = presentation === "page" ? "h1" : "h2";
  const isModal = presentation === "modal";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busyAction, setBusyAction] = useState<BusyAction>(null);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState("");
  const [confirmationResent, setConfirmationResent] = useState(false);
  const attemptRef = useRef(false);
  const busy = busyAction !== null;

  const emailValid = !validateEmail(email);
  const bannerError = error || callbackError || "";
  const bannerNotice = !bannerError ? notice || info : "";

  function focusField(id: string) {
    const run = () => document.getElementById(id)?.focus();
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(run);
    else setTimeout(run, 0);
  }

  function clearError(field: keyof AuthFieldErrors) {
    setErrors((previous) => {
      if (!(field in previous)) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    setError("");
    setInfo("");
    setUnconfirmedEmail("");
    clearError("email");
  }

  function handleEmailBlur() {
    setTouched((previous) => ({ ...previous, email: true }));
    const message = validateEmail(email);
    setErrors((previous) => {
      const next = { ...previous };
      if (message) next.email = message;
      else delete next.email;
      return next;
    });
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    setError("");
    setInfo("");
    clearError("password");
  }

  function handlePasswordBlur() {
    setTouched((previous) => ({ ...previous, password: true }));
    const message = validatePassword(password);
    setErrors((previous) => {
      const next = { ...previous };
      if (message) next.password = message;
      else delete next.password;
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (attemptRef.current) return;

    const nextErrors: AuthFieldErrors = {};
    const emailMessage = validateEmail(email);
    const passwordMessage = validatePassword(password);
    if (emailMessage) nextErrors.email = emailMessage;
    if (passwordMessage) nextErrors.password = passwordMessage;
    setTouched({ email: true, password: true });
    setErrors(nextErrors);
    setError("");
    setInfo("");
    setUnconfirmedEmail("");

    if (emailMessage) {
      focusField(emailId);
      return;
    }
    if (passwordMessage) {
      focusField(passwordId);
      return;
    }

    attemptRef.current = true;
    setBusyAction("login");
    try {
      const result = await signInWithEmail(email.trim().toLowerCase(), password);
      if (result.mfaRequired) {
        onMfaRequired(result.identity);
        return;
      }
      onAuthenticated(result.identity);
    } catch (caught) {
      const friendly = friendlyAuthError(caught);
      setError(friendly);
      if (/not confirmed/i.test(friendly)) {
        setUnconfirmedEmail(email.trim().toLowerCase());
      }
    } finally {
      attemptRef.current = false;
      setBusyAction(null);
    }
  }

  async function handleGoogle() {
    if (attemptRef.current) return;
    attemptRef.current = true;
    setBusyAction("google");
    setError("");
    setInfo("");
    try {
      const authorizeUrl = await getGoogleAuthorizeUrl();
      // Mark this as an explicit OAuth attempt so the /auth callback can show
      // the success confirmation and restore the intended destination.
      rememberOAuthIntent(safeReturnTo);
      // On success the browser navigates to Google; keep the button busy.
      window.location.assign(authorizeUrl);
    } catch (caught) {
      clearOAuthIntent();
      setError(friendlyAuthError(caught));
      attemptRef.current = false;
      setBusyAction(null);
    }
  }

  async function resendConfirmation() {
    if (attemptRef.current) return;
    const target = unconfirmedEmail || email.trim().toLowerCase();
    if (!target) return;
    attemptRef.current = true;
    setBusyAction("resend");
    try {
      await resendConfirmationEmail(target);
      setConfirmationResent(true);
      setError("");
      setInfo(`A fresh confirmation link is on its way to ${target}.`);
      toast.success("Confirmation email sent again.");
    } catch (caught) {
      setError(friendlyAuthError(caught));
    } finally {
      attemptRef.current = false;
      setBusyAction(null);
    }
  }

  return (
    <div className={styles.formBody}>
      <header className={styles.head}>
        <Heading className={styles.title}>Customer Login</Heading>
      </header>

      {bannerNotice && (
        <div className={`${styles.banner} ${styles.bannerNotice}`} role="status">
          <Mail className={styles.bannerIcon} aria-hidden="true" />
          <div className={styles.bannerBody}>{bannerNotice}</div>
        </div>
      )}
      {bannerError && (
        <div className={styles.banner} role="alert">
          <TriangleAlert className={styles.bannerIcon} aria-hidden="true" />
          <div className={styles.bannerBody}>
            {bannerError}
            {unconfirmedEmail && (
              <div>
                <button
                  type="button"
                  className={styles.bannerAction}
                  disabled={busy || confirmationResent}
                  onClick={() => void resendConfirmation()}
                >
                  {busyAction === "resend"
                    ? "Sending…"
                    : confirmationResent
                      ? "Email sent again"
                      : "Resend confirmation email"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <form
        className={styles.form}
        onSubmit={handleSubmit}
        noValidate
        aria-busy={busyAction === "login"}
      >
        <AuthFormField
          id={emailId}
          name="email"
          type="email"
          label="Email"
          placeholder="name@example.com"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          value={email}
          onChange={handleEmailChange}
          onBlur={handleEmailBlur}
          error={errors.email}
          valid={Boolean(touched.email && emailValid)}
          disabled={busy}
        />
        <AuthFormField
          id={passwordId}
          name="password"
          type={showPassword ? "text" : "password"}
          label="Password"
          placeholder="Your password"
          autoComplete="current-password"
          value={password}
          onChange={handlePasswordChange}
          onBlur={handlePasswordBlur}
          error={errors.password}
          disabled={busy}
          trailing={
            <RevealButton
              visible={showPassword}
              onToggle={() => setShowPassword((visible) => !visible)}
              label="password"
              disabled={busy}
            />
          }
        />

        <div className={styles.forgotRow}>
          <Link
            to="/forgot-password"
            className={styles.forgotLink}
            onClick={isModal ? onClose : undefined}
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          className={styles.primaryButton}
          disabled={busy}
          aria-busy={busyAction === "login"}
        >
          {busyAction === "login" ? (
            <>
              <Loader2 className={styles.spinner} aria-hidden="true" />
              Signing in…
            </>
          ) : (
            "Login"
          )}
        </button>
      </form>

      <div className={styles.divider} aria-hidden="true">
        <span>or</span>
      </div>

      <button
        type="button"
        className={styles.googleButton}
        onClick={() => void handleGoogle()}
        disabled={busy}
      >
        {busyAction === "google" ? (
          <Loader2 className={styles.spinner} aria-hidden="true" />
        ) : (
          <GoogleMark className={styles.googleMark} />
        )}
        {busyAction === "google" ? "Connecting to Google…" : "Continue with Google"}
      </button>

      <p className={styles.switchLine}>
        No account yet?{" "}
        {isModal ? (
          <button
            type="button"
            className={styles.linkButton}
            onClick={() => onSwitchMode("register")}
          >
            Create account
          </button>
        ) : (
          <Link to="/register" search={registerSearch} className={styles.textLink}>
            Create account
          </Link>
        )}
      </p>

      <div className={styles.altLinks}>
        <Link
          to="/admin/login"
          className={styles.adminLink}
          onClick={isModal ? onClose : undefined}
          aria-label="Sign in as Administrator — open the restricted administrator console"
        >
          <ShieldCheck aria-hidden="true" />
          Administrator sign in
        </Link>
        {!isModal && (
          <Link to="/demo" className={styles.demoLink}>
            Explore the demo account
            <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
