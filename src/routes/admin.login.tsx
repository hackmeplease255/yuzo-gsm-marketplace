import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
  Wallet,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getAdminIdentity } from "@/lib/admin/admin.functions";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function friendlyAdminAuthError(caught: unknown): string {
  const err = caught as { message?: string; code?: string; status?: number } | null;
  const message = err?.message ?? "";
  const code = err?.code ?? "";
  if (/invalid login credentials/i.test(message) || code === "invalid_credentials") {
    return "Incorrect email or password. Check your administrator credentials and try again.";
  }
  if (/email not confirmed/i.test(message) || code === "email_not_confirmed") {
    return "This administrator email is not confirmed yet. Confirm it from your inbox first.";
  }
  if (/failed to fetch|network|load failed|fetch failed/i.test(message)) {
    return "Network error. Check your internet connection and try again.";
  }
  if (/rate limit|too many/i.test(message) || err?.status === 429) {
    return "Too many sign-in attempts. Wait a moment and try again.";
  }
  if (/administrator access required/i.test(message)) {
    return "This account does not have administrator access.";
  }
  return "Unable to sign in right now. Please try again.";
}

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "Administrator Sign In | TECHFIX UNLOCKER HUB" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const busyRef = useRef(false);

  const emailIssue = useMemo(() => {
    if (!email.trim()) return "Enter your administrator email address.";
    if (!EMAIL_PATTERN.test(email.trim()))
      return "Enter a valid email address, e.g. admin@example.com.";
    return "";
  }, [email]);

  const passwordIssue = !password ? "Enter your administrator password." : "";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("reset") === "1") {
      setNotice("Your administrator password was updated. Sign in with your new password.");
    }
  }, []);

  // An already-verified administrator visiting this page goes straight to the console.
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        if (!data.session) {
          setChecking(false);
          return;
        }
        const identity = await getAdminIdentity().catch(() => null);
        if (!active) return;
        if (identity?.isAdmin) {
          await navigate({ to: "/admin", replace: true });
          return;
        }
        // Non-admin session lingering in the browser should not stay signed in here.
        await supabase.auth.signOut();
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current) return;
    setError("");
    setNotice("");
    setTouched({ email: true, password: true });
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError("Enter a valid administrator email address.");
      return;
    }
    if (!password) {
      setError("Enter your administrator password.");
      return;
    }

    busyRef.current = true;
    setBusy(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (signInError) throw signInError;

      const identity = await getAdminIdentity();
      if (!identity.isAdmin) {
        await supabase.auth.signOut();
        throw new Error("administrator access required");
      }

      queryClient.clear();
      toast.success("Administrator signed in.");
      await navigate({ to: "/admin", replace: true });
    } catch (caught) {
      const message = friendlyAdminAuthError(caught);
      setError(message);
      if (!/incorrect email or password/i.test(message)) toast.error(message);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="adm-login">
      <div className="adm-login-glow" aria-hidden="true" />
      <div className="adm-login-wrap">
        <section className="adm-login-brand" aria-label="Administrator console information">
          <Link to="/" className="adm-login-back">
            <ArrowLeft aria-hidden="true" /> Back to storefront
          </Link>
          <div className="adm-login-logo">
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

          <span className="adm-login-eyebrow">
            <ShieldCheck aria-hidden="true" /> Restricted access
          </span>
          <h1>
            Command the <span>entire storefront</span> from one secure console.
          </h1>
          <p className="adm-login-lead">
            Sign in with a verified administrator account to manage services, Tool Rental and
            Activation pricing, customer orders, wallet deposits, support and system maintenance.
          </p>

          <ul className="adm-login-features">
            <li>
              <span>
                <Wrench aria-hidden="true" />
              </span>
              <div>
                <strong>Live pricing control</strong>
                <em>Update Tool Rental durations and Activation prices in real time.</em>
              </div>
            </li>
            <li>
              <span>
                <Users aria-hidden="true" />
              </span>
              <div>
                <strong>Accounts &amp; orders</strong>
                <em>Approve, process and complete orders with wallet refunds.</em>
              </div>
            </li>
            <li>
              <span>
                <Wallet aria-hidden="true" />
              </span>
              <div>
                <strong>Payments &amp; support</strong>
                <em>Verify deposits, review transactions and reply to customers.</em>
              </div>
            </li>
            <li>
              <span>
                <Sparkles aria-hidden="true" />
              </span>
              <div>
                <strong>Maintenance mode</strong>
                <em>Block customer access instantly while keeping admin bypass.</em>
              </div>
            </li>
          </ul>

          <p className="adm-login-security">
            <LockKeyhole aria-hidden="true" />
            <span>
              Every action is authorized in PostgreSQL using <code>public.user_roles</code> and
              row-level security - not just this screen.
            </span>
          </p>
        </section>

        <section className="adm-login-panel">
          <div className="adm-login-card">
            <div className="adm-login-card-head">
              <span className="adm-login-shield" aria-hidden="true">
                <ShieldCheck />
              </span>
              <div>
                <span className="adm-login-kicker">Administrator sign in</span>
                <h2>Welcome back, Administrator</h2>
                <p>Use your administrator email and password to open the dashboard.</p>
              </div>
            </div>

            {notice && !error && (
              <div className="adm-login-notice adm-login-notice-ok" role="status">
                <CheckCircle2 aria-hidden="true" /> {notice}
              </div>
            )}

            {error && (
              <div className="adm-login-notice adm-login-notice-error" role="alert">
                <ShieldAlert aria-hidden="true" /> {error}
              </div>
            )}

            <form className="adm-login-form" onSubmit={submit} noValidate aria-busy={busy}>
              <div className="adm-login-field">
                <label htmlFor="admin-email">Administrator email</label>
                <div
                  className={`adm-login-input ${touched.email && emailIssue ? "has-error" : ""}`}
                >
                  <Mail aria-hidden="true" />
                  <input
                    id="admin-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    inputMode="email"
                    placeholder="admin@example.com"
                    value={email}
                    disabled={busy || checking}
                    aria-invalid={touched.email && !!emailIssue}
                    aria-describedby={touched.email && emailIssue ? "admin-email-error" : undefined}
                    onChange={(event) => setEmail(event.target.value)}
                    onBlur={() => setTouched((state) => ({ ...state, email: true }))}
                  />
                </div>
                {touched.email && emailIssue && (
                  <p className="adm-login-field-error" id="admin-email-error">
                    {emailIssue}
                  </p>
                )}
              </div>

              <div className="adm-login-field">
                <div className="adm-login-label-row">
                  <label htmlFor="admin-password">Password</label>
                  <Link to="/admin/reset-password" className="adm-login-forgot">
                    Forgot password?
                  </Link>
                </div>
                <div
                  className={`adm-login-input ${touched.password && passwordIssue ? "has-error" : ""}`}
                >
                  <LockKeyhole aria-hidden="true" />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Your administrator password"
                    value={password}
                    disabled={busy || checking}
                    aria-invalid={touched.password && !!passwordIssue}
                    aria-describedby={
                      touched.password && passwordIssue ? "admin-password-error" : undefined
                    }
                    onChange={(event) => setPassword(event.target.value)}
                    onBlur={() => setTouched((state) => ({ ...state, password: true }))}
                  />
                  <button
                    type="button"
                    className="adm-login-eye"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    tabIndex={0}
                  >
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </button>
                </div>
                {touched.password && passwordIssue && (
                  <p className="adm-login-field-error" id="admin-password-error">
                    {passwordIssue}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="adm-login-submit"
                disabled={busy || checking}
                aria-busy={busy}
              >
                {busy || checking ? (
                  <>
                    <span className="adm-login-submit-spinner" aria-hidden="true" />
                    {checking ? "Checking session…" : "Verifying administrator access…"}
                  </>
                ) : (
                  <>
                    Sign in as Administrator
                    <ArrowRight aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <div className="adm-login-divider">
              <span>Customer account?</span>
            </div>

            <Link to="/auth" className="adm-login-customer-btn">
              Sign in as a customer instead
            </Link>

            <p className="adm-login-foot">
              <LockKeyhole aria-hidden="true" /> Only accounts with the verified administrator role
              can open the console. Administrator access cannot be self-registered.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
