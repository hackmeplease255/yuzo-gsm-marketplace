import { describe, expect, it } from "vitest";
import {
  DEFAULT_AUTH_DESTINATION,
  buildAuthHref,
  resolveAuthDestination,
  validateReturnTo,
} from "@/components/marketplace/login/redirect";
import {
  buildDepositSummary,
  formatAmountInput,
  validateDepositAmount,
  validateMobileMoneyPhone,
} from "@/components/marketplace/payments/add-funds/amount";
import {
  depositBadgeLabel,
  isDepositCheckFinished,
  mapPaymentStatus,
} from "@/components/marketplace/payments/payment-status/paymentStatus";
import {
  buildWalletSummary,
  trackablePendingDepositIds,
} from "@/components/marketplace/payments/wallet/walletSummary";
import {
  countTransactionsByCategory,
  filterTransactions,
  summarizeTransactions,
  transactionsToCsv,
} from "@/components/marketplace/payments/transactions/transactionFilters";
import type { DepositLike } from "@/components/marketplace/payments/types";
import type { Transaction } from "@/lib/marketplace";

const deposits: DepositLike[] = [
  {
    id: "pending-recent",
    amount: 10_000,
    method: "M-Pesa",
    reference: "REF-1",
    status: "pending",
    created_at: new Date().toISOString(),
    reviewed_at: null,
  },
  {
    id: "approved",
    amount: 25_000,
    method: "Card",
    reference: "REF-2",
    status: "approved",
    created_at: "2026-01-01T10:00:00.000Z",
    reviewed_at: "2026-01-01T10:05:00.000Z",
  },
  {
    id: "rejected",
    amount: 5_000,
    method: "Airtel Money",
    reference: "REF-3",
    status: "rejected",
    created_at: "2026-01-02T10:00:00.000Z",
    reviewed_at: "2026-01-02T10:02:00.000Z",
  },
];

const transactions: Transaction[] = [
  {
    id: "tx-deposit",
    user_id: "u1",
    kind: "deposit",
    amount: 10_000,
    description: "Deposit via M-Pesa",
    order_id: null,
    created_at: "2026-01-02T09:00:00.000Z",
  },
  {
    id: "tx-payment",
    user_id: "u1",
    kind: "payment",
    amount: -1_576,
    description: "Order payment",
    order_id: "order-1",
    created_at: "2026-01-03T09:00:00.000Z",
  },
  {
    id: "tx-refund",
    user_id: "u1",
    kind: "refund",
    amount: 1_576,
    description: "Order refund",
    order_id: "order-1",
    created_at: "2026-01-03T10:00:00.000Z",
  },
];

describe("post-login redirect safety", () => {
  it("defaults to the marketplace for missing or unsafe destinations", () => {
    expect(resolveAuthDestination(undefined)).toBe(DEFAULT_AUTH_DESTINATION);
    expect(resolveAuthDestination("https://evil.example")).toBe(DEFAULT_AUTH_DESTINATION);
    expect(resolveAuthDestination("//evil.example")).toBe(DEFAULT_AUTH_DESTINATION);
    expect(resolveAuthDestination("/\\evil.example")).toBe(DEFAULT_AUTH_DESTINATION);
    expect(validateReturnTo("javascript:alert(1)")).toBeNull();
    expect(validateReturnTo("/admin")).toBeNull();
    expect(validateReturnTo("/auth")).toBeNull();
  });

  it("preserves legitimate in-app destinations and query strings", () => {
    expect(validateReturnTo("/wallet")).toBe("/wallet");
    expect(validateReturnTo("/services/tsm-rent-3h?ref=nav#order")).toBe(
      "/services/tsm-rent-3h?ref=nav#order",
    );
    expect(buildAuthHref("login", "/wallet")).toBe("/auth?returnTo=%2Fwallet");
    expect(buildAuthHref("login", "https://evil.example")).toBe("/auth");
    expect(buildAuthHref("register", "/profile")).toBe("/register?returnTo=%2Fprofile");
  });
});

describe("add balance validation", () => {
  it("enforces the backend TZS limits and whole amounts", () => {
    expect(validateDepositAmount("")).toMatchObject({ ok: false });
    expect(validateDepositAmount("999")).toMatchObject({ ok: false });
    expect(validateDepositAmount("1000")).toEqual({ ok: true, amount: 1000 });
    expect(validateDepositAmount("10,000,000")).toEqual({ ok: true, amount: 10_000_000 });
    expect(validateDepositAmount("10000001")).toMatchObject({ ok: false });
  });

  it("builds a zero-fee summary using the real available balance", () => {
    const summary = buildDepositSummary("25000", 1_000);
    expect(summary).toMatchObject({
      amount: 25_000,
      available: 1_000,
      balanceAfter: 26_000,
      fee: 0,
      total: 25_000,
    });
    expect(formatAmountInput(25000)).toBe("25,000");
  });

  it("normalizes Tanzania mobile numbers and rejects invalid input", () => {
    expect(validateMobileMoneyPhone("0712 345 678")).toMatchObject({
      ok: true,
      normalized: "255712345678",
    });
    expect(validateMobileMoneyPhone("+255 712 345 678")).toMatchObject({
      ok: true,
      normalized: "255712345678",
    });
    expect(validateMobileMoneyPhone("123")).toMatchObject({ ok: false });
  });
});

describe("payment state mapping", () => {
  it("only shows success when the deposit row is approved", () => {
    expect(mapPaymentStatus({ depositStatus: "approved" }).state).toBe("success");
    const pendingCompleted = mapPaymentStatus({
      depositStatus: "pending",
      providerStatus: "COMPLETED",
      method: "M-Pesa",
    });
    expect(pendingCompleted.state).toBe("processing");
    expect(pendingCompleted.terminal).toBe(false);
  });

  it("maps provider failures, cancellation and verification separately", () => {
    expect(
      mapPaymentStatus({
        depositStatus: "pending",
        providerStatus: "CANCELLED",
        method: "Card",
      }).state,
    ).toBe("cancelled");
    expect(
      mapPaymentStatus({
        depositStatus: "rejected",
        providerStatus: "FAILED",
        method: "Card",
      }).state,
    ).toBe("failed");
    const verify = mapPaymentStatus({
      depositStatus: "pending",
      providerStatus: "NOT_FOUND",
      method: "Bank transfer",
    });
    expect(verify.state).toBe("verification_required");
    expect(verify.terminal).toBe(true);
    expect(isDepositCheckFinished({ depositStatus: "pending", providerStatus: "NOT_FOUND" })).toBe(
      true,
    );
    expect(depositBadgeLabel({ depositStatus: "approved" })).toBe("Approved");
  });
});

describe("wallet summary and ledger helpers", () => {
  it("derives wallet figures only from real rows", () => {
    const summary = buildWalletSummary(
      { available: 1_000, locked: 0, total_deposits: 25_000, total_spent: 1_576 },
      deposits,
    );
    expect(summary).toMatchObject({
      available: 1_000,
      pendingAmount: 10_000,
      pendingCount: 1,
      approvedDepositCount: 1,
      rejectedDepositCount: 1,
      totalDeposits: 25_000,
      totalSpent: 1_576,
    });
  });

  it("tracks recent/returned pending Fimi Pay deposits only", () => {
    const ids = trackablePendingDepositIds(deposits, new Set(["M-Pesa", "Card"]));
    expect(ids).toEqual(["pending-recent"]);
    const returned = trackablePendingDepositIds(deposits, new Set(["M-Pesa"]), {
      returnedId: "pending-recent",
    });
    expect(returned).toEqual(["pending-recent"]);
  });

  it("filters, summarizes and exports the transaction ledger", () => {
    expect(countTransactionsByCategory(transactions)).toMatchObject({
      all: 3,
      deposit: 1,
      payment: 1,
      refund: 1,
      other: 0,
    });
    expect(
      filterTransactions(transactions, { category: "payment", direction: "all", query: "order" }),
    ).toHaveLength(1);
    expect(
      filterTransactions(transactions, { category: "all", direction: "credit", query: "" }),
    ).toHaveLength(2);
    expect(summarizeTransactions(transactions)).toMatchObject({
      count: 3,
      credits: 11_576,
      debits: 1_576,
      net: 10_000,
    });
    const csv = transactionsToCsv(transactions);
    expect(csv).toContain('"Date","Type","Category"');
    expect(csv).toContain('"Order refund"');
  });
});
