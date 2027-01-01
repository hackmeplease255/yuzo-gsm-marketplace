import type { Tables } from "@/integrations/supabase/types";
import type { FimipayMethod } from "@/lib/fimipay.functions";
import type { Service, Transaction } from "@/lib/marketplace";

export type WalletRow = Tables<"wallets">;
export type DepositRequestRow = Tables<"deposit_requests">;
export type DepositStatus = "pending" | "approved" | "rejected";

/** Minimal deposit shape shared by the wallet, add-funds and status views. */
export type DepositLike = Pick<
  DepositRequestRow,
  "id" | "amount" | "method" | "reference" | "status" | "created_at" | "reviewed_at"
>;

export type PaymentMethodFlow = "mobile-money" | "hosted";

export type PaymentMethodOption = {
  /** Must match the exact provider method string stored in deposit_requests.method. */
  id: FimipayMethod;
  label: string;
  shortLabel: string;
  flow: PaymentMethodFlow;
  group: "mobile" | "hosted";
  /** Short badge shown on the method card ("Phone prompt", "Secure checkout"). */
  badge: string;
  description: string;
  /** Visual accent token used by the method mark. */
  tone: "mpesa" | "mixx" | "airtel" | "halo" | "bank" | "card";
};

/**
 * Customer-facing payment states derived strictly from real deposit / provider
 * data. "verification_required" is shown when the provider cannot be reached or
 * has no record yet — never as a fake success.
 */
export type PaymentFlowState =
  "waiting" | "processing" | "success" | "failed" | "cancelled" | "verification_required";

export type PaymentStatusView = {
  state: PaymentFlowState;
  title: string;
  description: string;
  tone: "info" | "pending" | "success" | "danger" | "warning";
  /** True when polling should stop and the outcome is final. */
  terminal: boolean;
  /** True when the customer can safely start a fresh payment attempt. */
  canRetry: boolean;
};

export type WalletSummary = {
  available: number;
  locked: number;
  totalDeposits: number;
  totalSpent: number;
  pendingAmount: number;
  pendingCount: number;
  approvedDepositCount: number;
  rejectedDepositCount: number;
};

export type TransactionCategory = "all" | "deposit" | "payment" | "refund" | "other";
export type TransactionDirection = "all" | "credit" | "debit";

export type TransactionFilters = {
  category: TransactionCategory;
  direction: TransactionDirection;
  query: string;
};

export type WalletTransaction = Transaction;

export type PaymentFaqItem = {
  question: string;
  answer: string;
};

export type TopUpContext = {
  services?: Service[];
};
