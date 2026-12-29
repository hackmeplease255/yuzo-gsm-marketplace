import { useId, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import styles from "../styles/AuthExperience.module.css";

type BaseFieldProps = {
  id: string;
  label: string;
  error?: string | undefined;
  className?: string | undefined;
};

type InputFieldProps = BaseFieldProps & {
  value: string;
  onChange: (value: string) => void;
  onBlur?: (() => void) | undefined;
  name?: string | undefined;
  type?: "text" | "email" | "password" | "tel" | undefined;
  placeholder?: string | undefined;
  autoComplete?: string | undefined;
  inputMode?: "text" | "email" | "tel" | "numeric" | undefined;
  autoCapitalize?: "none" | "sentences" | "words" | undefined;
  maxLength?: number | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  valid?: boolean | undefined;
  leading?: ReactNode;
  trailing?: ReactNode;
};

type SelectFieldProps = BaseFieldProps & {
  select: true;
  value: string;
  onChange: (value: string) => void;
  onBlur?: (() => void) | undefined;
  name?: string | undefined;
  disabled?: boolean | undefined;
  children: ReactNode;
};

export type AuthFormFieldProps = InputFieldProps | SelectFieldProps;

function isSelectField(props: AuthFormFieldProps): props is SelectFieldProps {
  return "select" in props && props.select === true;
}

/**
 * Rounded label-inside-field control used across the new authentication
 * experience. The label sits above the value row like the reference design,
 * while errors announce themselves and remain tied to the input.
 */
export function AuthFormField(props: AuthFormFieldProps) {
  const errorId = useId();
  const hasError = Boolean(props.error);

  if (isSelectField(props)) {
    return (
      <div
        className={[styles.field, props.className].filter(Boolean).join(" ")}
        data-invalid={hasError || undefined}
      >
        <div className={styles.fieldBox}>
          <label htmlFor={props.id} className={styles.fieldLabel}>
            {props.label}
          </label>
          <div className={styles.selectRow}>
            <select
              id={props.id}
              name={props.name}
              value={props.value}
              onChange={(event) => props.onChange(event.target.value)}
              onBlur={props.onBlur}
              disabled={props.disabled}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? errorId : undefined}
              className={styles.selectInput}
            >
              {props.children}
            </select>
            <ChevronDown className={styles.selectChevron} aria-hidden="true" />
          </div>
        </div>
        {hasError && (
          <p id={errorId} className={styles.fieldError} role="alert">
            {props.error}
          </p>
        )}
      </div>
    );
  }

  const { id, label, value, onChange, onBlur } = props;
  const showValid = Boolean(props.valid) && !hasError && !props.disabled;

  return (
    <div
      className={[styles.field, props.className].filter(Boolean).join(" ")}
      data-invalid={hasError || undefined}
      data-valid={showValid || undefined}
    >
      <div className={styles.fieldBox}>
        <label htmlFor={id} className={styles.fieldLabel}>
          {label}
        </label>
        <div className={styles.controlRow}>
          {props.leading}
          <input
            id={id}
            name={props.name}
            type={props.type ?? "text"}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onBlur={onBlur}
            placeholder={props.placeholder}
            autoComplete={props.autoComplete}
            inputMode={props.inputMode}
            autoCapitalize={props.autoCapitalize}
            maxLength={props.maxLength}
            disabled={props.disabled}
            readOnly={props.readOnly}
            required={props.required}
            aria-invalid={hasError || undefined}
            aria-describedby={hasError ? errorId : undefined}
            className={styles.textInput}
          />
          {showValid && (
            <span className={styles.validMark} aria-hidden="true">
              <Check />
            </span>
          )}
          {props.trailing}
        </div>
      </div>
      {hasError && (
        <p id={errorId} className={styles.fieldError} role="alert">
          {props.error}
        </p>
      )}
    </div>
  );
}
