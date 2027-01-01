import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "outline" | "ghost" | "danger" | "danger-outline" | "warning";
type Size = "md" | "sm";

export function AdminButton({
  variant = "outline",
  size = "md",
  loading = false,
  icon,
  children,
  className = "",
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}) {
  const variantClass =
    variant === "danger-outline" ? "adm-btn-danger-outline" : `adm-btn-${variant}`;
  return (
    <button
      type="button"
      className={`adm-btn ${variantClass} ${size === "sm" ? "adm-btn-sm" : ""} ${className}`.trim()}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="adm-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}
