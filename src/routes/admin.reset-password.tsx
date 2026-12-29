import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function friendlyResetError(caught: unknown): string {
  const err = caught as { message?: string; code?: string; status?: number } | null;
  const message = err?.message ?? "";
  const code = err?.code ?? "";
  if (
    /expired|invalid.*token|otp_expired|invalid.*link/i.test(message) ||
    /otp_expired/i.test(code)
  ) {
    return "This recovery link has expired or is invalid. Request a new reset link.";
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
  return "Unable to complete this request right now. Please try again.";
}

function passwordScore(password: string): { valid: boolean; label: string; score: number } {
  const checks = [
    password.length >= 8,
    /[A-Za-z]/.test(password) && /\d/.test(password),
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  return { valid: checks[0]! && checks[1]!, label: labels[score] ?? "Too weak", score };
}

type Mode = "request" | "reset" | "invalid";

export const Route = createFileRoute("/admin/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset Administrator Password | TECHFIX UNLOCKER HUB" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminResetPasswordPage,
});

function AdminResetPasswordPage() {
  const [mode, setMode] = useState<Mode>("request");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const strength = useMemo(() => passwordScore(password), [password]);

  // Decide whether this page was opened from a recovery email link.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(window.location.search);
    const callbackError =
      hash.get("error_description") ||
      hash.get("error") ||
      query.get("error_description") ||
      query.get("error");
    const errorCode = hash.get("error_code") || query.get("error_code");
    if (callbackError || errorCode) {
      setMode("invalid");
      setError(
        /expired/i.test(callbackError ?? "") || errorCode === "otp_expired"
          ? "This recovery link has expired. Request a new reset link below."
          : "This recovery link is invalid. Request a new reset link below.",
      );
      return;
    }
    const looksLikeRecovery = hash.get("type") === "recovery" || !!hash.get("access_token");
    if (looksLikeRecovery) setMode("reset");

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setMode("reset");
    });
    return () => subscription.unsubscribe();
  }, []);

  async function sendResetLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setMessage("");
    const clean = email.trim().toLowerCase();
    if (!clean) {
      setError("Enter your administrator email address.");
      return;
    }
    if (!EMAIL_PATTERN.test(clean)) {
      setError("Enter a valid email address, e.g. admin@example.com.");
      return;
    }
    setBusy(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(clean, {
        redirectTo: `${window.location.origin}/admin/reset-password`,
      });
      if (resetError) throw resetError;
      setMessage(
        `If an administrator account exists for ${clean}, we sent a password reset link. Open the link in the email to choose a new password.`,
      );
      toast.success("Password reset email sent.");
    } catch (caught) {
      setError(friendlyResetError(caught));
    } finally {
      setBusy(false);
    }
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (!password) {
      setError("Enter a new password.");
      return;
    }
    if (!strength.valid) {
      setError("Choose a password with at least 8 characters, including a letter and a number.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match. Type the same password in both fields.");
      return;
    }
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      await supabase.auth.signOut();
      toast.success("Administrator password updated.");
      window.location.replace("/admin/login?reset=1");
    } catch (caught) {
      setError(friendlyResetError(caught));
      setBusy(false);
    }
  }

  return (
    <div className="adm-login">
      <div className="adm-login-glow" aria-hidden="true" />
      <div className="adm-reset-wrap">
        <Link to="/admin/login" className="adm-login-back adm-reset-back">
          <ArrowLeft aria-hidden="true" /> Back to administrator sign in
        </Link>

        <div className="adm-login-logo adm-reset-logo">
          <span className="adm-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48">
              <path
                d="M14 20v-7a10 10 0 0 1 19-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path d="M6 20h33l-5 23H11z" fill="currentColor" />
              <path d="m27 23-9 11h7l-4 8 14-14h-8z" fill="#0b1730" />
            </svg>
          </span>
          <div>
            <strong>TECHFIX UNLOCKER</strong>
            <span>HUB · Administrator Console</span>
          </div>
        </div>

        <section className="adm-login-card adm-reset-card">
          <div className="adm-login-card-head">
            <span className="adm-login-shield" aria-hidden="true">
              {mode === "reset" ? <KeyRound /> : <LockKeyhole />}
            </span>
            <div>
              <span className="adm-login-kicker">
                {mode === "reset" ? "Choose a new password" : "Administrator password recovery"}
              </span>
              <h2>
                {mode === "reset"
                  ? "Set a new administrator password"
                  : mode === "invalid"
                    ? "Recovery link invalid"
                    : "Forgot your administrator password?"}
              </h2>
              <p>
                {mode === "reset"
                  ? "Your recovery link is verified. Choose a strong password for your administrator account."
                  : "Enter the administrator email address and we will send a secure reset link."}
              </p>
            </div>
          </div>

          {error && (
            <div className="adm-login-notice adm-login-notice-error" role="alert">
              <ShieldAlert aria-hidden="true" /> {error}
            </div>
          )}

          {message && (
            <div className="adm-login-notice adm-login-notice-ok" role="status">
              <CheckCircle2 aria-hidden="true" /> {message}
            </div>
          )}

          {mode === "reset" ? (
            <form className="adm-login-form" onSubmit={updatePassword} noValidate aria-busy={busy}>
              <div className="adm-login-field">
                <label htmlFor="admin-new-password">New password</label>
                <div className="adm-login-input">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    id="admin-new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 8 characters with a letter and number"
                    value={password}
                    disabled={busy}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    className="adm-login-eye"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </button>
                </div>
                <div className="adm-pw-meter" aria-live="polite">
                  <div className="adm-pw-bars" aria-hidden="true">
                    {[0, 1, 2, 3].map((index) => (
                      <i
                        key={index}
                        className={index < strength.score ? `is-on s${strength.score}` : ""}
                      />
                    ))}
                  </div>
                  <span>{password ? strength.label : "Password strength"}</span>
                </div>
              </div>

              <div className="adm-login-field">
                <label htmlFor="admin-confirm-password">Confirm new password</label>
                <div className="adm-login-input">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    id="admin-confirm-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Type the new password again"
                    value={confirm}
                    disabled={busy}
                    onChange={(event) => setConfirm(event.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className="adm-login-submit" disabled={busy} aria-busy={busy}>
                {busy ? (
                  <>
                    <span className="adm-login-submit-spinner" aria-hidden="true" /> Updating
                    password…
                  </>
                ) : (
                  <>
                    Update administrator password <ArrowRight aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <>
              <form className="adm-login-form" onSubmit={sendResetLink} noValidate aria-busy={busy}>
                <div className="adm-login-field">
                  <label htmlFor="admin-reset-email">Administrator email</label>
                  <div className="adm-login-input">
                    <Mail aria-hidden="true" />
                    <input
                      id="admin-reset-email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="admin@example.com"
                      value={email}
                      disabled={busy}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                  </div>
                </div>
                <button type="submit" className="adm-login-submit" disabled={busy} aria-busy={busy}>
                  {busy ? (
                    <>
                      <span className="adm-login-submit-spinner" aria-hidden="true" /> Sending reset
                      link…
                    </>
                  ) : (
                    <>
                      Send administrator reset link <ArrowRight aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
              {mode === "invalid" && (
                <p className="adm-login-foot">
                  <ShieldCheck aria-hidden="true" /> Request a fresh link above, then open it from
                  your inbox to set a new password.
                </p>
              )}
            </>
          )}

          <div className="adm-login-divider">
            <span>Remembered your password?</span>
          </div>
          <Link to="/admin/login" className="adm-login-customer-btn">
            Back to administrator sign in
          </Link>
        </section>
      </div>
    </div>
  );
}
