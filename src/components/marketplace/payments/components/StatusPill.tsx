import type { ReactNode } from "react";

export type StatusTone = "neutral" | "pending" | "success" | "danger" | "warning" | "info";

export function StatusPill({
  tone = "neutral",
  children,
  className,
}: {
  tone?: StatusTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`pay-pill pay-pill--${tone}${className ? ` ${className}` : ""}`}>
      {children}
    </span>
  );
}
