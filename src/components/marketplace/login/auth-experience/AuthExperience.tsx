import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "../session";
import { MfaChallenge } from "../mfa-challenge";
import { identityFromUser, type AuthIdentity } from "../auth-identity";
import {
  buildAuthHref,
  clearOAuthIntent,
  consumeOAuthIntent,
  readReturnToFromLocation,
  resolveAuthDestination,
  validateReturnTo,
} from "../redirect";
import { AuthModal } from "./components/AuthModal";
import { AuthSuccessScreen } from "./components/AuthSuccessScreen";
import { LoginForm } from "./forms/LoginForm";
import { RegistrationWizard } from "./forms/RegistrationWizard";
import type { AuthCallbackFeedback, AuthEntryMode, AuthPresentation } from "./types";
import { friendlyAuthError } from "../auth-service";
import styles from "./styles/AuthExperience.module.css";

export type AuthExperienceProps = {
  mode: AuthEntryMode;
  presentation?: AuthPresentation | undefined;
  /** Modal only: controls the Radix dialog open state (defaults to open). */
  open?: boolean | undefined;
  /** Validated in-app page to open after authentication (defaults to `/`). */
  returnTo?: string | null | undefined;
  onModeChange?: ((mode: AuthEntryMode) => void) | undefined;
  onSuccess?: (() => void) | undefined;
  onClose?: (() => void) | undefined;
};

const CALLBACK_ERROR_KEYS = ["error", "error_description", "error_code", "error_uri", "state"];

/**
 * Orchestrates the redesigned login and registration experience:
 * - reads OAuth callback errors / password-reset notices from the URL,
 * - sends customers who are already signed in straight to their intended page,
 * - shows the full-screen success confirmation only after an explicit sign-in,
 * - switches between login and the three-step registration wizard,
 * - hands over to the existing MFA challenge when Supabase requires AAL2.
 */
export function AuthExperience({
  mode,
  presentation = "page",
  open = true,
  returnTo,
  onModeChange,
  onSuccess,
  onClose,
}: AuthExperienceProps) {
  const navigate = useNavigate();
  const { user, ready } = useSession();
  const [feedback, setFeedback] = useState<AuthCallbackFeedback>({});
  const [mfaNeeded, setMfaNeeded] = useState(false);
  const [success, setSuccess] = useState<{
    identity: AuthIdentity;
    destination: string;
  } | null>(null);
  const checkedSessionRef = useRef(false);
  const mfaIdentityRef = useRef<AuthIdentity | undefined>(undefined);

  const modal = presentation === "modal";
  const safeReturnTo = useMemo(
    () => validateReturnTo(returnTo ?? readReturnToFromLocation()),
    [returnTo],
  );
  const destination = useMemo(() => resolveAuthDestination(safeReturnTo), [safeReturnTo]);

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
      // A failed provider callback must never be mistaken for a successful
      // OAuth return, so discard any pending intent marker.
      clearOAuthIntent();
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

  // Customers who are already signed in go straight to their destination
  // (or the dialog closes). A fresh Google OAuth intent marker means they have
  // just completed a provider sign-in, so that one case shows the success
  // confirmation; ordinary session restoration never does.
  useEffect(() => {
    if (!open) {
      checkedSessionRef.current = false;
      return;
    }
    if (!ready || checkedSessionRef.current) return;
    checkedSessionRef.current = true;
    if (!user) return;

    const oauthIntent = consumeOAuthIntent();
    if (oauthIntent) {
      setSuccess({
        identity: identityFromUser(user),
        destination: resolveAuthDestination(oauthIntent.returnTo),
      });
      return;
    }
    if (modal) onSuccess?.();
    else void navigate({ href: destination, replace: true });
  }, [open, ready, user, modal, navigate, onSuccess, destination]);

  useEffect(() => {
    setMfaNeeded(false);
    mfaIdentityRef.current = undefined;
  }, [mode]);

  useEffect(() => {
    if (!open) setSuccess(null);
  }, [open]);

  const handleSwitchMode = useCallback(
    (next: AuthEntryMode) => {
      if (next === mode) return;
      setFeedback({});
      setMfaNeeded(false);
      mfaIdentityRef.current = undefined;
      if (onModeChange) onModeChange(next);
      else void navigate({ href: buildAuthHref(next, safeReturnTo) });
    },
    [mode, navigate, onModeChange, safeReturnTo],
  );

  const completeSignIn = useCallback(
    async (kind: "login" | "register", identity?: AuthIdentity) => {
      let resolved: AuthIdentity | null = identity ?? (user ? identityFromUser(user) : null);
      if (!resolved) {
        try {
          const { data } = await supabase.auth.getUser();
          if (data.user) resolved = identityFromUser(data.user);
        } catch {
          /* fall through to a generic identity; the session is still real */
        }
      }
      const finalIdentity: AuthIdentity = resolved ?? { name: "Customer", email: "" };
      toast.success(
        kind === "register" ? "Account created. You are signed in." : "Signed in successfully.",
      );
      setSuccess({ identity: finalIdentity, destination });
    },
    [destination, user],
  );

  const handleMfaVerified = useCallback(() => {
    setMfaNeeded(false);
    void completeSignIn("login", mfaIdentityRef.current);
  }, [completeSignIn]);

  const handleMfaCancel = useCallback(() => {
    setMfaNeeded(false);
    mfaIdentityRef.current = undefined;
  }, []);

  const handleSuccessDone = useCallback(() => {
    if (!success) return;
    const target = success.destination;
    setSuccess(null);
    onSuccess?.();
    if (typeof window !== "undefined") {
      const current = window.location.pathname + window.location.search;
      if (current === target) return;
    }
    void navigate({ href: target, replace: true });
  }, [navigate, onSuccess, success]);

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
        returnTo={safeReturnTo}
        onSwitchMode={handleSwitchMode}
        onClose={onClose}
        onAuthenticated={(identity) => void completeSignIn("login", identity)}
        onMfaRequired={(identity) => {
          mfaIdentityRef.current = identity;
          setMfaNeeded(true);
        }}
      />
    );
  } else {
    content = (
      <RegistrationWizard
        key="register"
        presentation={presentation}
        callbackError={feedback.error}
        returnTo={safeReturnTo}
        onSwitchMode={handleSwitchMode}
        onClose={onClose}
        onAuthenticated={(identity) => void completeSignIn("register", identity)}
      />
    );
  }

  return (
    <>
      <AuthModal open={open} presentation={presentation} title={title} onRequestClose={onClose}>
        {content}
      </AuthModal>
      {success && <AuthSuccessScreen identity={success.identity} onDone={handleSuccessDone} />}
    </>
  );
}
