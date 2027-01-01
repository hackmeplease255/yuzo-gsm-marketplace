import { useState, type ReactNode } from "react";
import {
  Ban,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Loader2,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateTime, formatTzs } from "../components/format";
import { methodLabel } from "../payment-methods/methods";
import type { PaymentFlowState, PaymentStatusView } from "../types";
import "../styles/payments.css";

const STATE_ICON: Record<PaymentFlowState, typeof Clock3> = {
  waiting: Clock3,
  processing: Loader2,
  success: CheckCircle2,
  failed: XCircle,
  cancelled: Ban,
  verification_required: ShieldAlert,
};

const STATE_EYEBROW: Record<PaymentFlowState, string> = {
  waiting: "Payment pending",
  processing: "Payment processing",
  success: "Payment successful",
  failed: "Payment failed",
  cancelled: "Payment cancelled",
  verification_required: "Verification required",
};

export type PaymentStatusPanelProps = {
  status: PaymentStatusView;
  reference?: string | null;
  amount?: number | null;
  method?: string | null;
  createdAt?: string | null;
  reviewedAt?: string | null;
  phone?: string | null;
  /** Optional action buttons/links rendered under the metadata. */
  actions?: ReactNode;
  /** Heading level for the panel title (defaults to h2). */
  headingLevel?: "h1" | "h2" | "h3";
  className?: string;
};

/**
 * Shared customer-facing panel for every payment state: waiting, processing,
 * success, failed, cancelled and verification required. All metadata comes
 * from the actual deposit row; nothing is hard-coded or simulated.
 */
export function PaymentStatusPanel({
  status,
  reference,
  amount,
  method,
  createdAt,
  reviewedAt,
  phone,
  actions,
  headingLevel = "h2",
  className,
}: PaymentStatusPanelProps) {
  const [copied, setCopied] = useState(false);
  const Icon = STATE_ICON[status.state];
  const Heading = headingLevel;
  const spinning = status.state === "processing";
  const showLiveNote =
    !status.terminal && (status.state === "waiting" || status.state === "processing");

  async function copyReference() {
    if (!reference) return;
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      toast.success("Payment reference copied.");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error("Could not copy the reference. Select it manually instead.");
    }
  }

  return (
    <section
      className={`pay-status pay-status--${status.state} pay-tone--${status.tone}${className ? ` ${className}` : ""}`}
      data-payment-state={status.state}
      role="status"
      aria-live="polite"
    >
      <div className="pay-status-head">
        <span className="pay-status-icon" aria-hidden="true">
          <Icon size={26} className={spinning ? "pay-spin" : undefined} />
        </span>
        <div className="pay-status-heading">
          <p className="pay-status-eyebrow">{STATE_EYEBROW[status.state]}</p>
          <Heading className="pay-status-title">{status.title}</Heading>
          <p className="pay-status-desc">{status.description}</p>
        </div>
      </div>

      <dl className="pay-status-meta">
        {reference && (
          <div className="pay-status-meta-item pay-status-meta-ref">
            <dt>Reference</dt>
            <dd>
              <code>{reference}</code>
              <button
                type="button"
                className="pay-copy-btn"
                onClick={() => void copyReference()}
                aria-label="Copy payment reference"
              >
                {copied ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <Copy size={14} aria-hidden="true" />
                )}
                {copied ? "Copied" : "Copy"}
              </button>
            </dd>
          </div>
        )}
        {typeof amount === "number" && (
          <div className="pay-status-meta-item">
            <dt>Amount</dt>
            <dd className="pay-status-amount">{formatTzs(amount)}</dd>
          </div>
        )}
        {method && (
          <div className="pay-status-meta-item">
            <dt>Payment method</dt>
            <dd>{methodLabel(method)}</dd>
          </div>
        )}
        {createdAt && (
          <div className="pay-status-meta-item">
            <dt>Started</dt>
            <dd>{formatDateTime(createdAt)}</dd>
          </div>
        )}
        {reviewedAt && (
          <div className="pay-status-meta-item">
            <dt>Last update</dt>
            <dd>{formatDateTime(reviewedAt)}</dd>
          </div>
        )}
        {phone && (
          <div className="pay-status-meta-item">
            <dt>Phone</dt>
            <dd>{phone}</dd>
          </div>
        )}
      </dl>

      {showLiveNote && (
        <p className="pay-status-live">
          <span className="pay-status-pulse" aria-hidden="true" />
          Checking automatically. Keep this page open — your balance updates only after Fimi Pay
          confirms the payment.
        </p>
      )}

      {actions && <div className="pay-status-actions">{actions}</div>}
    </section>
  );
}
