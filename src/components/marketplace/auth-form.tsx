import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "./session";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { MfaChallenge } from "./mfa-challenge";

type AuthMode = "login" | "register" | "forgot" | "reset";

type AuthFormProps = {
  mode: AuthMode;
  presentation?: "page" | "modal";
  onModeChange?: (mode: "login" | "register") => void;
  onSuccess?: () => void;
};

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

export function AuthForm({ mode, presentation = "page", onModeChange, onSuccess }: AuthFormProps) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [recovery, setRecovery] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mfaNeeded, setMfaNeeded] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [confirmationResent, setConfirmationResent] = useState(false);
  const navigate = useNavigate();
  const { user } = useSession();
  const modal = presentation === "modal";

  useEffect(() => {
    if (mode === "reset")
      setRecovery(new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery");
  }, [mode]);

  useEffect(() => {
    setError("");
    setMessage("");
    setShowPassword(false);
    setPendingEmail("");
    setConfirmationResent(false);
  }, [mode]);

  const title = {
    login: modal ? "Customer Login" : "Welcome back",
    register: modal ? "Create Account" : "Create your account",
    forgot: "Forgot your password?",
    reset: "Set a new password",
  }[mode];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    try {
      if (mode === "register") {
        const ref = new URLSearchParams(window.location.search).get("ref");
        const result = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              display_name: String(form.get("name")),
              username: String(form.get("username")),
              ref,
            },
          },
        });
        if (result.error) throw result.error;
        setPendingEmail(email);
        setConfirmationResent(false);
        setMessage(`We sent a confirmation link to ${email}. Open it to activate your account.`);
      } else if (mode === "login") {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
        const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (assurance?.nextLevel === "aal2" && assurance.currentLevel !== "aal2") {
          setMfaNeeded(true);
          return;
        }
        onSuccess?.();
        await navigate({ to: "/dashboard" });
      } else if (mode === "forgot") {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/reset-password",
        });
        if (result.error) throw result.error;
        setMessage("If this email has an account, a password reset link has been sent.");
      } else {
        if (!recovery) throw new Error("Open the password recovery link from your email.");
        const result = await supabase.auth.updateUser({ password });
        if (result.error) throw result.error;
        setMessage("Your password has been updated.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function googleErrorText(message: string) {
    if (
      /missing oauth secret|unsupported provider|provider is not enabled|not enabled/i.test(message)
    ) {
      return "Google sign-in isn't enabled on this deployment yet. Use your email and password below — the team can switch Google on from the auth settings.";
    }
    if (/redirect/i.test(message)) {
      return "Google returned to an address this site isn't allowed to use yet. Use your email and password below.";
    }
    return message;
  }

  async function googleSignIn() {
    setBusy(true);
    setError("");
    const result = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (result.error) {
      setError(googleErrorText(result.error.message));
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    if (!pendingEmail) return;
    setBusy(true);
    setError("");
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: pendingEmail,
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (resendError) {
      setError(resendError.message);
      return;
    }
    setConfirmationResent(true);
    setMessage(`A fresh confirmation link is on its way to ${pendingEmail}.`);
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
              onSuccess?.();
              void navigate({ to: "/dashboard" });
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
      ) : (
        <form onSubmit={submit}>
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
                  <Link className="auth-forgot" to="/forgot-password">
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
                  minLength={8}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  placeholder={mode === "reset" ? "Your new password" : "Your password"}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="error-message mb-4" role="alert">
              {error}
            </p>
          )}

          {mode === "register" && (
            <label className="auth-terms">
              <input type="checkbox" required />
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

          <Button className="auth-submit" disabled={busy} type="submit">
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Login"
                : mode === "register"
                  ? "Create account"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Update password"}
            <ArrowRight />
          </Button>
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
        </>
      )}

      {!modal && mode === "login" && (
        <p className="auth-footer">
          <Link className="text-link" to="/demo">
            Explore the demo account →
          </Link>
        </p>
      )}
      {!modal && user && mode === "login" && (
        <div className="mt-5">
          <Button asChild variant="secondary" className="w-full">
            <Link to="/dashboard">Continue to your dashboard</Link>
          </Button>
        </div>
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
