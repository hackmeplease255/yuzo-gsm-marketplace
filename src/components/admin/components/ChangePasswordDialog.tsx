import { useMemo, useState } from "react";
import { Eye, EyeOff, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Modal } from "./primitives";

type SecretFieldProps = {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  autoComplete: string;
  disabled: boolean;
  onChange: (value: string) => void;
};

function SecretField({
  id,
  label,
  value,
  placeholder,
  autoComplete,
  disabled,
  onChange,
}: SecretFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="adm-login-field">
      <label htmlFor={id}>{label}</label>
      <div className="adm-login-input">
        <LockKeyhole aria-hidden="true" />
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="adm-login-eye"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          disabled={disabled}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

function scorePassword(password: string): { valid: boolean; label: string; score: number } {
  const hasLength = password.length >= 8;
  const hasLetterAndNumber = /[A-Za-z]/.test(password) && /\d/.test(password);
  const checks = [
    hasLength,
    hasLetterAndNumber,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  return { valid: hasLength && hasLetterAndNumber, label: labels[score] ?? "Too weak", score };
}

function friendlyPasswordError(caught: unknown): string {
  const err = caught as { message?: string; code?: string; status?: number } | null;
  const message = err?.message ?? "";
  const code = err?.code ?? "";
  if (/invalid login credentials/i.test(message) || code === "invalid_credentials") {
    return "Your current password is incorrect.";
  }
  if (
    /new password should be different|same_password/i.test(message) ||
    /same_password/i.test(code)
  ) {
    return "Choose a new password that is different from your current password.";
  }
  if (/rate limit|too many/i.test(message) || err?.status === 429) {
    return "Too many attempts. Wait a moment and try again.";
  }
  if (/failed to fetch|network|load failed|fetch failed/i.test(message)) {
    return "Network error. Check your internet connection and try again.";
  }
  if (/password should be at least|weak password|password is too short/i.test(message)) {
    return "Choose a stronger password with at least 8 characters, including a letter and a number.";
  }
  return "Unable to update the password right now. Please try again.";
}

export function ChangePasswordDialog({
  adminEmail,
  onClose,
}: {
  adminEmail: string;
  onClose: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const strength = useMemo(() => scorePassword(newPassword), [newPassword]);

  async function submit() {
    if (busy) return;
    setError("");
    if (!currentPassword) {
      setError("Enter your current password.");
      return;
    }
    if (!newPassword) {
      setError("Enter a new password.");
      return;
    }
    if (!strength.valid) {
      setError("Choose a password with at least 8 characters, including a letter and a number.");
      return;
    }
    if (newPassword === currentPassword) {
      setError("Choose a new password that is different from your current password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match. Type the same password in both fields.");
      return;
    }

    setBusy(true);
    try {
      // Verify the current password before applying a change so a walked-away
      // session cannot be used to silently replace the administrator password.
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: adminEmail,
        password: currentPassword,
      });
      if (verifyError) throw verifyError;

      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Administrator password updated.", {
        description: "Use your new password the next time you sign in.",
      });
      onClose();
    } catch (caught) {
      const message = friendlyPasswordError(caught);
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Change administrator password"
      subtitle={`Update the password for ${adminEmail}. You stay signed in after changing it.`}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <>
          <button type="button" className="adm-btn adm-btn-ghost" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="adm-btn adm-btn-primary"
            disabled={busy}
            onClick={() => void submit()}
          >
            {busy ? (
              <Loader2 className="adm-spin" aria-hidden="true" />
            ) : (
              <LockKeyhole aria-hidden="true" />
            )}
            {busy ? "Updating password…" : "Update password"}
          </button>
        </>
      }
    >
      <form
        className="adm-login-form"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {error && (
          <div className="adm-error" role="alert">
            {error}
          </div>
        )}

        <SecretField
          id="adm-change-current-password"
          label="Current password"
          value={currentPassword}
          placeholder="Enter your current password"
          autoComplete="current-password"
          disabled={busy}
          onChange={setCurrentPassword}
        />

        <SecretField
          id="adm-change-new-password"
          label="New password"
          value={newPassword}
          placeholder="At least 8 characters with a letter and number"
          autoComplete="new-password"
          disabled={busy}
          onChange={setNewPassword}
        />

        <div className="adm-pw-meter" aria-live="polite">
          <div className="adm-pw-bars" aria-hidden="true">
            {[0, 1, 2, 3].map((index) => (
              <i key={index} className={index < strength.score ? `is-on s${strength.score}` : ""} />
            ))}
          </div>
          <span>{newPassword ? strength.label : "Password strength"}</span>
        </div>

        <SecretField
          id="adm-change-confirm-password"
          label="Confirm new password"
          value={confirmPassword}
          placeholder="Type the new password again"
          autoComplete="new-password"
          disabled={busy}
          onChange={setConfirmPassword}
        />

        <p className="adm-footnote">
          <ShieldCheck aria-hidden="true" />
          Use at least 8 characters with a letter and a number. Your current password is verified
          before the change is saved.
        </p>
      </form>
    </Modal>
  );
}
