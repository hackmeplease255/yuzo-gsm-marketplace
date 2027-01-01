import { useEffect, useRef, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { maskEmail, type AuthIdentity } from "../../auth-identity";
import styles from "../styles/AuthSuccessScreen.module.css";

/** How long the full-screen confirmation stays before entering the app. */
export const AUTH_SUCCESS_DURATION_MS = 2600;

export type AuthSuccessScreenProps = {
  identity: AuthIdentity;
  /** Called once the brief transition finishes. */
  onDone: () => void;
  durationMs?: number;
};

/**
 * Full-screen confirmation shown only after an explicit successful sign-in
 * (email/password, sign-up with an immediate session, MFA or Google OAuth).
 * It never appears for failed attempts or ordinary session restoration.
 */
export function AuthSuccessScreen({
  identity,
  onDone,
  durationMs = AUTH_SUCCESS_DURATION_MS,
}: AuthSuccessScreenProps) {
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const timer = window.setTimeout(() => doneRef.current(), Math.max(0, durationMs));
    return () => window.clearTimeout(timer);
  }, [durationMs]);

  const displayName = identity.name.trim() || "Customer";
  const masked = maskEmail(identity.email);
  const timing = { "--success-duration": `${durationMs}ms` } as CSSProperties;

  const screen = (
    <div
      className={styles.screen}
      data-auth-success=""
      role="status"
      aria-live="polite"
      aria-label="Signed in successfully"
      style={timing}
    >
      <span className={styles.aurora} aria-hidden="true" />
      <span className={styles.grid} aria-hidden="true" />

      <div className={styles.content}>
        <div className={styles.emblem} aria-hidden="true">
          <span className={styles.emblemGlow} />
          <span className={styles.emblemHalo} />
          <svg className={styles.emblemSvg} viewBox="0 0 128 128" fill="none">
            <circle
              className={styles.emblemRing}
              cx="64"
              cy="64"
              r="54"
              stroke="url(#auth-success-gold)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              className={styles.emblemCheck}
              d="M41 66.5 57 82 88 47"
              stroke="url(#auth-success-gold)"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <defs>
              <linearGradient id="auth-success-gold" x1="24" y1="18" x2="104" y2="110">
                <stop offset="0%" stopColor="#ffe7ad" />
                <stop offset="48%" stopColor="#f3c35d" />
                <stop offset="100%" stopColor="#d59a33" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <p className={styles.eyebrow}>TECHFIX UNLOCKER HUB</p>
        <h1 className={styles.heading}>Signed in successfully</h1>
        <p className={styles.welcome}>
          Welcome, <strong className={styles.name}>{displayName}</strong>.
        </p>
        {masked && <p className={styles.email}>{masked}</p>}

        <div className={styles.progress} aria-hidden="true">
          <span className={styles.progressBar} />
        </div>
        <p className={styles.hint}>Opening your marketplace…</p>
      </div>
    </div>
  );

  // Render at the document root so the confirmation always covers the page,
  // including when sign-in happened inside the Radix auth modal portal.
  if (typeof document === "undefined") return screen;
  return createPortal(screen, document.body);
}
