import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Loader2, X } from "lucide-react";
import { toast } from "sonner";

function portalTarget(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  return document.querySelector<HTMLElement>(".adm-root") ?? document.body;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function timeAgo(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value);
}

export function initials(name: string, email = ""): string {
  const source = name.trim() || email.trim();
  if (!source) return "?";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return (parts[0]?.[0] ?? "?")
    .concat(parts[1]?.[0] ?? "")
    .toUpperCase()
    .slice(0, 2);
}

export type PillTone = "neutral" | "blue" | "green" | "amber" | "red" | "purple" | "gold";

export function Pill({
  tone = "neutral",
  children,
  dot = false,
}: {
  tone?: PillTone;
  children: ReactNode;
  dot?: boolean;
}) {
  return (
    <span className={`adm-pill adm-pill-${tone}`}>
      {dot && <i className="adm-pill-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function orderStatusTone(status: string): PillTone {
  switch (status) {
    case "success":
      return "green";
    case "processing":
      return "blue";
    case "pending":
      return "amber";
    case "claim":
      return "purple";
    case "rejected":
    case "cancelled":
      return "red";
    default:
      return "neutral";
  }
}

export function orderStatusLabel(status: string): string {
  return (
    {
      pending: "Pending",
      processing: "Processing",
      success: "Completed",
      claim: "Under claim",
      rejected: "Rejected",
      cancelled: "Cancelled",
      refunded: "Refunded",
    }[status] ?? status
  );
}

export function depositStatusTone(status: string): PillTone {
  return status === "approved" ? "green" : status === "rejected" ? "red" : "amber";
}

export function ticketStatusTone(status: string): PillTone {
  return status === "resolved" ? "green" : status === "in_progress" ? "blue" : "amber";
}

export function ticketStatusLabel(status: string): string {
  return (
    {
      open: "Open",
      in_progress: "In progress",
      resolved: "Resolved",
    }[status] ?? status
  );
}

export function SectionHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="adm-section-heading">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {actions && <div className="adm-section-actions">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="adm-empty">
      <span className="adm-empty-icon" aria-hidden="true">
        {icon}
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <span className="adm-spinner" role="status" aria-label={label}>
      <Loader2 className="adm-spin" aria-hidden="true" />
    </span>
  );
}

export function useEscape(onEscape: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    function handler(event: KeyboardEvent) {
      if (event.key === "Escape") onEscape();
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [active, onEscape]);
}

export function useBodyLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [active]);
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  size = "default",
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "default" | "wide";
}) {
  useEscape(onClose, true);
  useBodyLock(true);
  const target = portalTarget();
  if (!target) return null;
  return createPortal(
    <div
      className="adm-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`adm-modal ${size === "wide" ? "adm-modal-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="adm-modal-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close">
            <X aria-hidden="true" />
          </button>
        </header>
        <div className="adm-modal-body">{children}</div>
        {footer && <footer className="adm-modal-foot">{footer}</footer>}
      </div>
    </div>,
    target,
  );
}

export type ConfirmRequest = {
  title: string;
  message: string;
  details?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger" | "warning";
  onConfirm: () => Promise<void>;
};

export function ConfirmDialog({
  request,
  onClose,
}: {
  request: ConfirmRequest | null;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!request) return undefined;
    setBusy(false);
    setError("");
    const timer = window.setTimeout(() => confirmRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [request]);

  useEscape(() => {
    if (!busy) onClose();
  }, !!request);
  useBodyLock(!!request);

  if (!request) return null;
  const tone = request.tone ?? "primary";
  const target = portalTarget();
  if (!target) return null;

  async function confirm() {
    if (busy || !request) return;
    setBusy(true);
    setError("");
    try {
      await request.onConfirm();
      onClose();
    } catch (caught) {
      const text = caught instanceof Error ? caught.message : "The action could not be completed.";
      setError(text);
      toast.error(text);
    } finally {
      setBusy(false);
    }
  }

  return createPortal(
    <div
      className="adm-overlay adm-overlay-top"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        className="adm-confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="adm-confirm-title"
        aria-describedby="adm-confirm-desc"
      >
        <div className={`adm-confirm-icon adm-confirm-icon-${tone}`} aria-hidden="true">
          <AlertTriangle />
        </div>
        <h3 id="adm-confirm-title">{request.title}</h3>
        <p id="adm-confirm-desc">{request.message}</p>
        {request.details && request.details.length > 0 && (
          <ul className="adm-confirm-list">
            {request.details.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
        {error && (
          <p className="adm-error" role="alert">
            {error}
          </p>
        )}
        <div className="adm-confirm-actions">
          <button type="button" className="adm-btn adm-btn-ghost" disabled={busy} onClick={onClose}>
            {request.cancelLabel ?? "Cancel"}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={`adm-btn ${tone === "danger" ? "adm-btn-danger" : tone === "warning" ? "adm-btn-warning" : "adm-btn-primary"}`}
            disabled={busy}
            onClick={() => void confirm()}
          >
            {busy && <Loader2 className="adm-spin" aria-hidden="true" />}
            {request.confirmLabel ?? "Confirm"}
          </button>
        </div>
      </div>
    </div>,
    target,
  );
}
