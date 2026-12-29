import { Eye, EyeOff } from "lucide-react";
import styles from "../styles/AuthExperience.module.css";

/** Eye toggle used inside password fields to show or hide the typed value. */
export function RevealButton({
  visible,
  onToggle,
  label,
  disabled,
}: {
  visible: boolean;
  onToggle: () => void;
  /** Lower-case field name, e.g. "password" or "confirm password". */
  label: string;
  disabled?: boolean | undefined;
}) {
  return (
    <button
      type="button"
      className={styles.revealButton}
      onClick={onToggle}
      aria-label={visible ? `Hide ${label}` : `Show ${label}`}
      aria-pressed={visible}
      disabled={disabled}
    >
      {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
    </button>
  );
}
