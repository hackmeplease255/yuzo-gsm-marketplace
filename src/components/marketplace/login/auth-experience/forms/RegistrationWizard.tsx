import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, ChevronDown, Loader2, Mail, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { AuthFormField } from "../components/AuthFormField";
import { AuthStepIndicator } from "../components/AuthStepIndicator";
import { GoogleMark } from "../components/GoogleMark";
import { RevealButton } from "../components/RevealButton";
import type {
  AuthEntryMode,
  AuthFieldErrors,
  AuthFieldName,
  AuthPresentation,
  RegistrationDirection,
  RegistrationStep,
} from "../types";
import {
  COUNTRY_DIAL_OPTIONS,
  DEFAULT_COUNTRY_ISO,
  DEFAULT_WALLET_CURRENCY,
  WALLET_CURRENCY_OPTIONS,
  findCountry,
  type CountryDialOption,
} from "../data";
import {
  EMAIL_PATTERN,
  friendlyAuthError,
  getGoogleAuthorizeUrl,
  normalizeLocalPhone,
  passwordChecks,
  registerAccount,
  resendConfirmationEmail,
} from "../../auth-service";
import type { AuthIdentity } from "../../auth-identity";
import { clearOAuthIntent, rememberOAuthIntent, validateReturnTo } from "../../redirect";
import styles from "../styles/AuthExperience.module.css";

export type RegistrationWizardProps = {
  presentation?: AuthPresentation | undefined;
  callbackError?: string | undefined;
  /** Validated in-app destination to restore after authentication/OAuth. */
  returnTo?: string | null | undefined;
  onSwitchMode: (mode: AuthEntryMode) => void;
  onClose?: (() => void) | undefined;
  /** Called when the account was created and a session is already active. */
  onAuthenticated: (identity?: AuthIdentity) => void;
};

type BusyAction = "register" | "google" | "resend" | null;

const FIELD_ORDER: AuthFieldName[] = [
  "fullName",
  "email",
  "phone",
  "currency",
  "password",
  "confirmPassword",
];

function firstErrorField(errors: AuthFieldErrors): AuthFieldName | null {
  return FIELD_ORDER.find((field) => Boolean(errors[field])) ?? null;
}

function validateName(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your full name.";
  if (trimmed.length < 2) return "Enter your full name as it should appear on your account.";
  if (trimmed.length > 80) return "Keep your name under 80 characters.";
  return "";
}

function validateEmail(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email address.";
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Enter a valid email address, for example name@example.com.";
  }
  return "";
}

function validatePhone(rawPhone: string, country: CountryDialOption) {
  if (!rawPhone.trim()) return "Enter your WhatsApp number.";
  const local = normalizeLocalPhone(rawPhone, country.dial);
  if (!local) return "Enter a valid WhatsApp number.";
  if (country.localPattern) {
    if (!country.localPattern.test(local)) {
      return country.localError ?? "Enter a valid WhatsApp number for the selected country.";
    }
    return "";
  }
  if (local.length < 6) {
    return "That number looks too short. Enter your mobile number without the country code.";
  }
  if (local.length > 12) {
    return "That number looks too long. Remove the country code or leading zero.";
  }
  return "";
}

function validatePasswordPair(password: string, confirmPassword: string): AuthFieldErrors {
  const next: AuthFieldErrors = {};
  if (!password) {
    next.password = "Enter a password.";
  } else if (!passwordChecks(password).valid) {
    next.password =
      "Choose a password with at least 8 characters, including a letter and a number.";
  }
  if (!confirmPassword) {
    next.confirmPassword = "Type your password again.";
  } else if (password && confirmPassword !== password) {
    next.confirmPassword = "Passwords do not match. Type the same password in both fields.";
  }
  return next;
}

/**
 * Three-step customer registration:
 *   1. Full name + email (Continue, Google, Login)
 *   2. WhatsApp number with country dialing code + wallet currency
 *   3. Password + confirmation with live strength rules, Back / Create account
 */
export function RegistrationWizard({
  presentation = "page",
  callbackError,
  returnTo,
  onSwitchMode,
  onClose,
  onAuthenticated,
}: RegistrationWizardProps) {
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const isModal = presentation === "modal";
  const safeReturnTo = validateReturnTo(returnTo);
  const loginSearch = safeReturnTo && safeReturnTo !== "/" ? { returnTo: safeReturnTo } : {};
  const Heading = presentation === "page" ? "h1" : "h2";
  const fieldIds: Record<AuthFieldName, string> = {
    fullName: `${baseId}-fullName`,
    email: `${baseId}-email`,
    phone: `${baseId}-phone`,
    currency: `${baseId}-currency`,
    password: `${baseId}-password`,
    confirmPassword: `${baseId}-confirmPassword`,
  };

  const [step, setStep] = useState<RegistrationStep>(1);
  const [direction, setDirection] = useState<RegistrationDirection>("forward");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [countryIso, setCountryIso] = useState(DEFAULT_COUNTRY_ISO);
  const [phoneLocal, setPhoneLocal] = useState("");
  const [currency, setCurrency] = useState<string>(DEFAULT_WALLET_CURRENCY);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<AuthFieldName, boolean>>>({});
  const [serverError, setServerError] = useState("");
  const [busyAction, setBusyAction] = useState<BusyAction>(null);
  const [status, setStatus] = useState<"form" | "confirmation">("form");
  const [pendingEmail, setPendingEmail] = useState("");
  const [confirmationResent, setConfirmationResent] = useState(false);
  const attemptRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const previousStepRef = useRef<RegistrationStep>(step);

  const busy = busyAction !== null;
  const country = findCountry(countryIso);
  const strength = useMemo(() => passwordChecks(password), [password]);
  const calloutError = serverError || callbackError || "";

  // Move focus to the first field of the new step and reset panel scroll.
  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;
    const suffix = step === 1 ? "fullName" : step === 2 ? "phone" : "password";
    const targetId = `${baseId}-${suffix}`;
    const panel = stageRef.current?.closest("[data-auth-panel]");
    if (panel) panel.scrollTop = 0;
    const frame =
      typeof requestAnimationFrame === "function"
        ? requestAnimationFrame(() => document.getElementById(targetId)?.focus())
        : null;
    return () => {
      if (frame !== null && typeof cancelAnimationFrame === "function") cancelAnimationFrame(frame);
    };
  }, [step, baseId]);

  function focusField(field: AuthFieldName) {
    const id = fieldIds[field];
    const run = () => document.getElementById(id)?.focus();
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(run);
    else setTimeout(run, 0);
  }

  function clearError(field: AuthFieldName) {
    setErrors((previous) => {
      if (!(field in previous)) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function touch(field: AuthFieldName, message: string) {
    setTouched((previous) => ({ ...previous, [field]: true }));
    setErrors((previous) => {
      const next = { ...previous };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  }

  function goToStep(next: RegistrationStep, nextDirection: RegistrationDirection) {
    setDirection(nextDirection);
    setErrors({});
    setServerError("");
    setShowPassword(false);
    setShowConfirm(false);
    setStep(next);
  }

  function validateStepOne(): AuthFieldErrors {
    const next: AuthFieldErrors = {};
    const nameMessage = validateName(fullName);
    if (nameMessage) next.fullName = nameMessage;
    const emailMessage = validateEmail(email);
    if (emailMessage) next.email = emailMessage;
    return next;
  }

  function validateStepTwo(): AuthFieldErrors {
    const next: AuthFieldErrors = {};
    const phoneMessage = validatePhone(phoneLocal, country);
    if (phoneMessage) next.phone = phoneMessage;
    if (!WALLET_CURRENCY_OPTIONS.some((option) => option.code === currency)) {
      next.currency = "Choose a wallet currency.";
    }
    return next;
  }

  function handleStepOneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const nextErrors = validateStepOne();
    setTouched((previous) => ({ ...previous, fullName: true, email: true }));
    const first = firstErrorField(nextErrors);
    if (first) {
      setErrors(nextErrors);
      focusField(first);
      return;
    }
    goToStep(2, "forward");
  }

  function handleStepTwoSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const nextErrors = validateStepTwo();
    setTouched((previous) => ({ ...previous, phone: true, currency: true }));
    const first = firstErrorField(nextErrors);
    if (first) {
      setErrors(nextErrors);
      focusField(first);
      return;
    }
    goToStep(3, "forward");
  }

  function handleBack() {
    if (busy) return;
    if (step === 3) goToStep(2, "back");
    else if (step === 2) goToStep(1, "back");
  }

  async function handleGoogle() {
    if (attemptRef.current) return;
    attemptRef.current = true;
    setBusyAction("google");
    setServerError("");
    try {
      const authorizeUrl = await getGoogleAuthorizeUrl();
      rememberOAuthIntent(safeReturnTo);
      // On success the browser navigates to Google; keep the button busy.
      window.location.assign(authorizeUrl);
    } catch (caught) {
      clearOAuthIntent();
      setServerError(friendlyAuthError(caught));
      attemptRef.current = false;
      setBusyAction(null);
    }
  }

  async function handleCreateAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (attemptRef.current) return;

    const stepOneErrors = validateStepOne();
    const stepTwoErrors = validateStepTwo();
    const stepThreeErrors = validatePasswordPair(password, confirmPassword);
    const merged: AuthFieldErrors = { ...stepOneErrors, ...stepTwoErrors, ...stepThreeErrors };
    const first = firstErrorField(merged);
    if (first) {
      setTouched({
        fullName: true,
        email: true,
        phone: true,
        currency: true,
        password: true,
        confirmPassword: true,
      });
      setErrors(merged);
      if (stepOneErrors.fullName || stepOneErrors.email) {
        setDirection("back");
        setStep(1);
      } else if (stepTwoErrors.phone || stepTwoErrors.currency) {
        setDirection("back");
        setStep(2);
      } else {
        focusField(first);
      }
      return;
    }

    attemptRef.current = true;
    setBusyAction("register");
    setServerError("");
    try {
      const ref =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("ref")
          : null;
      const dialDigits = country.dial.replace(/\D/g, "");
      const localDigits = normalizeLocalPhone(phoneLocal, country.dial);
      const result = await registerAccount({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: `+${dialDigits}${localDigits}`,
        currency,
        password,
        ref,
      });

      if (result.status === "signed-in") {
        onAuthenticated(result.identity);
        return;
      }

      setPendingEmail(result.email);
      setConfirmationResent(false);
      setStatus("confirmation");
      toast.success("Account created. Check your email to confirm it.");
    } catch (caught) {
      setServerError(friendlyAuthError(caught));
    } finally {
      attemptRef.current = false;
      setBusyAction(null);
    }
  }

  async function resendConfirmation() {
    if (!pendingEmail || attemptRef.current) return;
    attemptRef.current = true;
    setBusyAction("resend");
    setServerError("");
    try {
      await resendConfirmationEmail(pendingEmail);
      setConfirmationResent(true);
      toast.success("Confirmation email sent again.");
    } catch (caught) {
      setServerError(friendlyAuthError(caught));
    } finally {
      attemptRef.current = false;
      setBusyAction(null);
    }
  }

  const switchToLogin = () => onSwitchMode("login");
  const switchToLoginControl = isModal ? (
    <button type="button" className={styles.linkButton} onClick={switchToLogin}>
      Login
    </button>
  ) : (
    <Link to="/auth" search={loginSearch} className={styles.textLink}>
      Login
    </Link>
  );

  /* ---------------------------------------------------------------- *
   * Email confirmation state
   * ---------------------------------------------------------------- */
  if (status === "confirmation") {
    return (
      <div className={styles.formBody}>
        <header className={styles.head}>
          <Heading className={styles.title}>Confirm your email</Heading>
        </header>

        <div
          className={`${styles.banner} ${styles.bannerNotice} ${styles.confirmationCard}`}
          role="status"
        >
          <Mail className={styles.bannerIcon} aria-hidden="true" />
          <div className={styles.bannerBody}>
            <p className={styles.confirmationTitle}>
              We sent a confirmation link to {pendingEmail}.
            </p>
            <p className={styles.confirmationText}>
              Open the link in that email to activate your account, then sign in.
            </p>
            <p className={styles.confirmationHint}>
              Didn&apos;t receive it? Check your spam folder, or send it again.
            </p>
          </div>
        </div>

        {serverError && (
          <div className={styles.banner} role="alert">
            <TriangleAlert className={styles.bannerIcon} aria-hidden="true" />
            <div className={styles.bannerBody}>{serverError}</div>
          </div>
        )}

        <div className={styles.actionsStack}>
          <button
            type="button"
            className={styles.primaryButton}
            disabled={busyAction === "resend" || confirmationResent}
            onClick={() => void resendConfirmation()}
          >
            {busyAction === "resend" ? (
              <>
                <Loader2 className={styles.spinner} aria-hidden="true" />
                Sending…
              </>
            ) : confirmationResent ? (
              "Email sent again"
            ) : (
              "Resend confirmation email"
            )}
          </button>
          <button type="button" className={styles.backButton} onClick={switchToLogin}>
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------- *
   * Step content
   * ---------------------------------------------------------------- */
  const banner = calloutError ? (
    <div className={styles.banner} role="alert">
      <TriangleAlert className={styles.bannerIcon} aria-hidden="true" />
      <div className={styles.bannerBody}>{calloutError}</div>
    </div>
  ) : null;

  return (
    <div className={styles.formBody}>
      <header className={styles.head}>
        <Heading className={styles.title}>Customer registration</Heading>
        <AuthStepIndicator step={step} total={3} />
      </header>

      {banner}

      <div className={styles.stepStage} data-direction={direction}>
        <div key={step} ref={stageRef} className={styles.stepPane}>
          {step === 1 && (
            <>
              <form
                className={styles.form}
                onSubmit={handleStepOneSubmit}
                noValidate
                aria-busy={busyAction === "register"}
              >
                <AuthFormField
                  id={fieldIds.fullName}
                  name="name"
                  label="Full name"
                  placeholder="First and last name"
                  autoComplete="name"
                  autoCapitalize="words"
                  value={fullName}
                  onChange={(value) => {
                    setFullName(value);
                    setServerError("");
                    clearError("fullName");
                  }}
                  onBlur={() => touch("fullName", validateName(fullName))}
                  error={errors.fullName}
                  valid={Boolean(touched.fullName && !validateName(fullName))}
                  disabled={busy}
                />
                <AuthFormField
                  id={fieldIds.email}
                  name="email"
                  type="email"
                  label="Email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  value={email}
                  onChange={(value) => {
                    setEmail(value);
                    setServerError("");
                    clearError("email");
                  }}
                  onBlur={() => touch("email", validateEmail(email))}
                  error={errors.email}
                  valid={Boolean(touched.email && !validateEmail(email))}
                  disabled={busy}
                />

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={busy}
                  aria-busy={busyAction === "register"}
                >
                  Continue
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

              <p className={styles.switchLine}>Already have an account? {switchToLoginControl}</p>
            </>
          )}

          {step === 2 && (
            <>
              <form
                className={styles.form}
                onSubmit={handleStepTwoSubmit}
                noValidate
                aria-busy={busyAction === "register"}
              >
                <AuthFormField
                  id={fieldIds.phone}
                  name="phone"
                  type="tel"
                  label="WhatsApp number"
                  placeholder={country.placeholder}
                  autoComplete="tel"
                  inputMode="tel"
                  value={phoneLocal}
                  onChange={(value) => {
                    setPhoneLocal(value.replace(/[^\d\s()-]/g, "").slice(0, 18));
                    setServerError("");
                    clearError("phone");
                  }}
                  onBlur={() => touch("phone", validatePhone(phoneLocal, country))}
                  error={errors.phone}
                  disabled={busy}
                  leading={
                    <span className={styles.dialSelect}>
                      <img className={styles.flag} src={country.flag} alt="" draggable={false} />
                      <span className={styles.dialCode}>{country.dial}</span>
                      <ChevronDown className={styles.dialChevron} aria-hidden="true" />
                      <select
                        className={styles.dialNative}
                        aria-label="Country dialing code"
                        value={countryIso}
                        onChange={(event) => {
                          setCountryIso(event.target.value);
                          setServerError("");
                          clearError("phone");
                        }}
                        disabled={busy}
                      >
                        {COUNTRY_DIAL_OPTIONS.map((option) => (
                          <option key={option.iso} value={option.iso}>
                            {option.name} ({option.dial})
                          </option>
                        ))}
                      </select>
                    </span>
                  }
                />
                <AuthFormField
                  select
                  id={fieldIds.currency}
                  name="currency"
                  label="Wallet currency"
                  value={currency}
                  onChange={(value) => {
                    setCurrency(value);
                    setServerError("");
                    clearError("currency");
                  }}
                  onBlur={() => {
                    setTouched((previous) => ({ ...previous, currency: true }));
                  }}
                  error={errors.currency}
                  disabled={busy}
                >
                  {WALLET_CURRENCY_OPTIONS.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.label}
                    </option>
                  ))}
                </AuthFormField>
                <p className={styles.fieldHint}>
                  Wallet top-ups and balances settle in TZS. USD is kept as a display preference for
                  prices.
                </p>

                <div className={styles.buttonRow}>
                  <button
                    type="button"
                    className={styles.backButton}
                    onClick={handleBack}
                    disabled={busy}
                  >
                    <ArrowLeft aria-hidden="true" />
                    Back
                  </button>
                  <button
                    type="submit"
                    className={styles.primaryButton}
                    disabled={busy}
                    aria-busy={busyAction === "register"}
                  >
                    Continue
                  </button>
                </div>
              </form>

              <p className={styles.switchLine}>Already have an account? {switchToLoginControl}</p>
            </>
          )}

          {step === 3 && (
            <>
              <form
                className={styles.form}
                onSubmit={handleCreateAccount}
                noValidate
                aria-busy={busyAction === "register"}
              >
                <AuthFormField
                  id={fieldIds.password}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  label="Password"
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  value={password}
                  onChange={(value) => {
                    setPassword(value);
                    setServerError("");
                    clearError("password");
                    if (touched.confirmPassword && confirmPassword) {
                      const mismatch =
                        value && confirmPassword !== value
                          ? "Passwords do not match. Type the same password in both fields."
                          : "";
                      touch("confirmPassword", mismatch);
                    }
                  }}
                  onBlur={() => {
                    const pair = validatePasswordPair(password, confirmPassword);
                    touch("password", pair.password ?? "");
                  }}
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

                <div className={styles.passwordBlock} aria-live="polite">
                  <div className={styles.strengthRow}>
                    <span
                      className={styles.strengthBars}
                      data-score={strength.score}
                      aria-hidden="true"
                    >
                      {[0, 1, 2, 3].map((index) => (
                        <i
                          key={index}
                          className={`${styles.strengthBar}${
                            index < strength.score ? ` ${styles.strengthBarOn}` : ""
                          }`}
                        />
                      ))}
                    </span>
                    <span className={styles.strengthLabel}>
                      {password ? strength.label : "Password strength"}
                    </span>
                  </div>
                  <ul className={styles.ruleList}>
                    {strength.checks.map((check) => (
                      <li
                        key={check.label}
                        className={`${styles.rule}${check.ok ? ` ${styles.ruleOk}` : ""}`}
                      >
                        <span className={styles.ruleIcon} aria-hidden="true">
                          <Check />
                        </span>
                        <span>{check.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <AuthFormField
                  id={fieldIds.confirmPassword}
                  name="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  label="Confirm password"
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(value) => {
                    setConfirmPassword(value);
                    setServerError("");
                    clearError("confirmPassword");
                  }}
                  onBlur={() => {
                    const pair = validatePasswordPair(password, confirmPassword);
                    touch("confirmPassword", pair.confirmPassword ?? "");
                  }}
                  error={errors.confirmPassword}
                  disabled={busy}
                  trailing={
                    <RevealButton
                      visible={showConfirm}
                      onToggle={() => setShowConfirm((visible) => !visible)}
                      label="confirm password"
                      disabled={busy}
                    />
                  }
                />

                <div className={styles.buttonRow}>
                  <button
                    type="button"
                    className={styles.backButton}
                    onClick={handleBack}
                    disabled={busy}
                  >
                    <ArrowLeft aria-hidden="true" />
                    Back
                  </button>
                  <button
                    type="submit"
                    className={styles.primaryButton}
                    disabled={busy}
                    aria-busy={busyAction === "register"}
                  >
                    {busyAction === "register" ? (
                      <>
                        <Loader2 className={styles.spinner} aria-hidden="true" />
                        Creating account…
                      </>
                    ) : (
                      "Create account"
                    )}
                  </button>
                </div>
              </form>

              <p className={styles.switchLine}>Already have an account? {switchToLoginControl}</p>

              <p className={styles.consent}>
                By creating an account, you agree to our{" "}
                <Link
                  to="/legal/$policy"
                  params={{ policy: "terms" }}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.consentLink}
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  to="/legal/$policy"
                  params={{ policy: "privacy" }}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.consentLink}
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
