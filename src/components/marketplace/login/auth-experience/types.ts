import type { ReactNode } from "react";

export type AuthEntryMode = "login" | "register";
export type AuthPresentation = "page" | "modal";
export type RegistrationStep = 1 | 2 | 3;
export type RegistrationDirection = "forward" | "back";

export type AuthFieldErrors = {
  fullName?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
  currency?: string | undefined;
  password?: string | undefined;
  confirmPassword?: string | undefined;
};

export type AuthFieldName = keyof AuthFieldErrors;

export type AuthSelectFieldProps = {
  select: true;
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: (() => void) | undefined;
  name?: string | undefined;
  disabled?: boolean | undefined;
  error?: string | undefined;
  className?: string | undefined;
  children: ReactNode;
};

export type AuthInputFieldProps = {
  select?: false | undefined;
  id: string;
  label: string;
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
  error?: string | undefined;
  valid?: boolean | undefined;
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string | undefined;
};

export type AuthFormFieldProps = AuthInputFieldProps | AuthSelectFieldProps;

export type AuthModeSwitchProps = {
  mode: AuthEntryMode;
  onModeChange?: ((mode: AuthEntryMode) => void) | undefined;
  onClose?: (() => void) | undefined;
};

export type AuthCallbackFeedback = {
  notice?: string | undefined;
  error?: string | undefined;
};
