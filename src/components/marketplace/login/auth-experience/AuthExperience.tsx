import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useSession } from "../session";
import { MfaChallenge } from "../mfa-challenge";
import { AuthModal } from "./components/AuthModal";
import { LoginForm } from "./forms/LoginForm";
import { RegistrationWizard } from "./forms/RegistrationWizard";
import type {
  AuthCallbackFeedback,
  AuthEntryMode,
  AuthPresentation,
} from "./types";
import { friendlyAuthError } from "../auth-service";
import styles from "./styles/AuthExperience.module.css";

export type AuthExperienceProps = {
  mode: AuthEntryMode;
  presentation?: AuthPresentation | undefined;
  /** Modal only: controls the Radix dialog open state (defaults to open). */
  open?: boolean | undefined;
  onModeChange?: ((mode: AuthEntryMode) => void) | undefined;
  onSuccess?: (() => void) | undefined;
  onClose?: (() => void) | undefined;
};

const CALLBACK_ERROR_KEYS = [
  "error",
  "error_description",
  "error_code",
  "error_uri",
  "state",
];

/**
 * Orchestrates the redesigned login and registration experience:
 * - reads OAuth callback errors / password-reset notices from the URL,
 * - sends customers who are already signed in straight to their dashboard,
 * - switches between login and the three-step registration wizard,
 * - hands over to the existing MFA challenge when Supabase requires AAL2.
 */
export function AuthExperience({
  mode,
  presentation = "page",
  open = true,
  onModeChange,
  onSuccess,
  onClose,
}: AuthExperienceProps) {
  const navigate = useNavigate();
  const { user, ready } = useSession();
  const [feedback, setFeedback] = useState<AuthCallbackFeedback>({});
  const [mfaNeeded, setMfaNeeded] = useState(false);
  const checkedSessionRef = useRef(false);

  const modal = presentation === "modal";

  // Surface OAuth callback errors and the "password updated" confirmation after
  // the reset flow redirects to /auth?reset=1, then clean the URL.
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    let notice: string | undefined;
    let error: string | undefined;

    if (mode === "login" && url.searchParams.get("reset") === "1") {
      notice = "Your password was updated. Sign in with your new password.";
    }

    const rawError =
      url.searchParams.get("error_description") ||
      url.searchParams.get("error") ||
      hash.get("error_description") ||
      hash.get("error");
    if (rawError) {
      if (/access_denied|cancel|denied/i.test(rawError)) {
        error = "Google sign-in was cancelled. You can try again or use your email and password.";
      } else {
        error = friendlyAuthError(new Error(rawError));
      }
      for (const key of CALLBACK_ERROR_KEYS) url.searchParams.delete(key);
      const cleanHash = new URLSearchParams();
      for (const [key, value] of hash) {
        if (!CALLBACK_ERROR_KEYS.includes(key)) cleanHash.set(key, value);
      }
      url.hash = cleanHash.toString();
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }

    setFeedback({ notice, error });
  }, [mode, open]);

  // Send customers who are already signed in to their dashboard (or close the
  // dialog). Runs once each time the experience becomes visible.
  useEffect(() => {
    if (!open) {
      checkedSessionRef.current = false;
      return;
    }
    if (!ready || checkedSessionRef.current) return;
    checkedSessionRef.current = true;
    if (!user) return;
    if (modal) onSuccess?.();
    else void navigate({ to: "/dashboard", replace: true });
  }, [open, ready, user, modal, navigate, onSuccess]);

  useEffect(() => {
    setMfaNeeded(false);
  }, [mode]);

  const handleSwitchMode = useCallback(
    (next: AuthEntryMode) => {
      if (next === mode) return;
      setFeedback({});
      setMfaNeeded(false);
      if (onModeChange) onModeChange(next);
      else void navigate({ to: next === "login" ? "/auth" : "/register" });
    },
    [mode, navigate, onModeChange],
  );

  const completeSignIn = useCallback(
    (kind: "login" | "register") => {
      toast.success(
        kind === "register" ? "Account created. You are signed in." : "Signed in successfully.",
      );
      onSuccess?.();
      void navigate({ to: "/dashboard", replace: true });
    },
    [navigate, onSuccess],
  );

  const handleMfaVerified = useCallback(() => {
    setMfaNeeded(false);
    completeSignIn("login");
  }, [completeSignIn]);

  const handleMfaCancel = useCallback(() => {
    setMfaNeeded(false);
  }, []);

  const title = mode === "register" ? "Create Account" : "Customer Login";

  let content;
  if (mfaNeeded) {
    content = (
      <div className={styles.mfaWrap}>
        <MfaChallenge onVerified={handleMfaVerified} onCancel={handleMfaCancel} />
      </div>
    );
  } else if (mode === "login") {
    content = (
      <LoginForm
        key="login"
        presentation={presentation}
        notice={feedback.notice}
        callbackError={feedback.error}
        onSwitchMode={handleSwitchMode}
        onClose={onClose}
        onAuthenticated={() => completeSignIn("login")}
        onMfaRequired={() => setMfaNeeded(true)}
      />
    );
  } else {
    content = (
      <RegistrationWizard
        key="register"
        presentation={presentation}
        callbackError={feedback.error}
        onSwitchMode={handleSwitchMode}
        onClose={onClose}
        onAuthenticated={() => completeSignIn("register")}
      />
    );
  }

  return (
    <AuthModal
      open={open}
      presentation={presentation}
      title={title}
      onRequestClose={onClose}
    >
      {content}
    </AuthModal>
  );
}
