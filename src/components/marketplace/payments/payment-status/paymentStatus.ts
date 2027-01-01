import { isHostedMethod, methodLabel } from "../payment-methods/methods";
import type { PaymentFlowState, PaymentStatusView } from "../types";

const SUCCESS_PROVIDER_STATUSES = new Set(["COMPLETED", "SUCCESS"]);
const CANCELLED_PROVIDER_STATUSES = new Set(["CANCELLED", "CANCELED", "EXPIRED"]);
const FAILED_PROVIDER_STATUSES = new Set(["FAILED", "REJECTED", "ERROR", "DECLINED"]);

export type PaymentStatusInput = {
  /** Status of the real deposit_requests row: pending | approved | rejected. */
  depositStatus?: string | null;
  /** Status returned by checkFimipayDeposit / reconcileFimipayOrder. */
  providerStatus?: string | null;
  /** Optional reason message returned by the provider. */
  message?: string | null;
  /** Stored payment method, used for waiting-state instructions. */
  method?: string | null;
  /** True for pending deposits that have no automatic provider verification path. */
  manualFlow?: boolean;
};

export function isPaymentStateTerminal(state: PaymentFlowState): boolean {
  return state === "success" || state === "failed" || state === "cancelled";
}

/**
 * Maps real deposit + provider statuses to a customer-facing payment state.
 *
 * Rules that protect customers:
 * - "success" is returned ONLY when the deposit row itself is approved, which
 *   in this backend happens exclusively inside the row-locked credit function
 *   `confirm_fimipay_deposit` (or verified provider confirmation). A provider
 *   "COMPLETED" status with a still-pending deposit is shown as "processing".
 * - Provider cancellation / failure states map to cancelled / failed.
 * - Missing or unavailable provider verification maps to verification_required
 *   rather than pretending the payment succeeded or failed.
 */
export function mapPaymentStatus(input: PaymentStatusInput): PaymentStatusView {
  const deposit = (input.depositStatus ?? "pending").toLowerCase();
  const provider = (input.providerStatus ?? "").trim().toUpperCase();
  const message = (input.message ?? "").trim();
  const hosted = isHostedMethod(input.method ?? null);

  if (deposit === "approved") {
    return {
      state: "success",
      title: "Payment confirmed",
      description:
        "Fimi Pay confirmed your payment. The full amount has been added to your wallet balance.",
      tone: "success",
      terminal: true,
      canRetry: false,
    };
  }

  if (deposit === "rejected") {
    if (CANCELLED_PROVIDER_STATUSES.has(provider)) {
      return {
        state: "cancelled",
        title: "Payment cancelled",
        description:
          message ||
          "This payment was cancelled before it was completed. No money was added to your wallet, and you can start a new payment anytime.",
        tone: "warning",
        terminal: true,
        canRetry: true,
      };
    }
    return {
      state: "failed",
      title: "Payment not completed",
      description:
        message ||
        "Fimi Pay did not complete this payment. No money was added to your wallet. Check your details and try again, or contact support if you were charged.",
      tone: "danger",
      terminal: true,
      canRetry: true,
    };
  }

  // Deposit is still pending. Provider details refine what the customer sees,
  // but they can never turn this into a success state.
  if (CANCELLED_PROVIDER_STATUSES.has(provider)) {
    return {
      state: "cancelled",
      title: "Payment cancelled",
      description:
        message ||
        "This payment was cancelled before it was completed. No money was added to your wallet.",
      tone: "warning",
      terminal: true,
      canRetry: true,
    };
  }

  if (FAILED_PROVIDER_STATUSES.has(provider)) {
    return {
      state: "failed",
      title: "Payment not completed",
      description:
        message ||
        "Fimi Pay could not complete this payment. No money was added to your wallet. You can try again or contact support.",
      tone: "danger",
      terminal: true,
      canRetry: true,
    };
  }

  if (SUCCESS_PROVIDER_STATUSES.has(provider)) {
    return {
      state: "processing",
      title: "Confirming your payment",
      description:
        "Fimi Pay reports this payment as complete. Your wallet will update as soon as the confirmation is verified.",
      tone: "pending",
      terminal: false,
      canRetry: false,
    };
  }

  if (provider === "NOT_FOUND" || provider === "NOT_CONFIGURED") {
    return {
      state: "verification_required",
      title: "Verification required",
      description:
        "We could not verify this payment automatically. If you were charged, contact support with the reference below. Your wallet is only credited after Fimi Pay confirms the payment.",
      tone: "warning",
      terminal: true,
      canRetry: false,
    };
  }

  if (provider === "UNKNOWN") {
    return {
      state: "verification_required",
      title: "Verification required",
      description:
        "We could not check this payment with Fimi Pay right now. We will keep trying automatically. If you were charged, contact support with the reference below.",
      tone: "warning",
      terminal: false,
      canRetry: false,
    };
  }

  if (input.manualFlow) {
    return {
      state: "verification_required",
      title: "Verification required",
      description:
        "This deposit is waiting for manual verification. Keep your payment reference handy and contact support if it takes longer than expected.",
      tone: "warning",
      terminal: false,
      canRetry: false,
    };
  }

  if (hosted) {
    return {
      state: "waiting",
      title: "Waiting for payment",
      description:
        "Complete the payment on the secure Fimi Pay checkout page. You can return to this page at any time to check the status.",
      tone: "pending",
      terminal: false,
      canRetry: false,
    };
  }

  const label = methodLabel(input.method ?? null);
  return {
    state: "waiting",
    title: "Waiting for payment",
    description:
      input.method && label !== "—"
        ? `Approve the payment prompt sent to your ${label} line. Your wallet is credited automatically after Fimi Pay confirms the payment.`
        : "Approve the payment prompt on your phone. Your wallet is credited automatically after Fimi Pay confirms the payment.",
    tone: "pending",
    terminal: false,
    canRetry: false,
  };
}

/** Whether polling should stop for a checkFimipayDeposit result. */
export function isDepositCheckFinished(result: {
  depositStatus: string;
  providerStatus?: string | null;
}): boolean {
  if (result.depositStatus !== "pending") return true;
  const provider = (result.providerStatus ?? "").toUpperCase();
  return provider === "NOT_FOUND" || provider === "NOT_CONFIGURED";
}

/** Short badge label for a deposit request row. */
export function depositBadgeLabel(input: PaymentStatusInput): string {
  const view = mapPaymentStatus(input);
  switch (view.state) {
    case "success":
      return "Approved";
    case "waiting":
      return "Waiting for payment";
    case "processing":
      return "Confirming";
    case "cancelled":
      return "Cancelled";
    case "verification_required":
      return "Verification required";
    default:
      return "Not completed";
  }
}

/** Tone used for deposit badges and pills. */
export function depositTone(
  input: PaymentStatusInput,
): "pending" | "success" | "danger" | "warning" {
  const view = mapPaymentStatus(input);
  if (view.state === "success") return "success";
  if (view.state === "failed") return "danger";
  if (view.state === "cancelled" || view.state === "verification_required") return "warning";
  if (view.state === "processing") return "pending";
  return "pending";
}
