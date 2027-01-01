import type { Transaction } from "@/lib/marketplace";
import { formatDate, formatDateTime, formatTzs, titleCaseKind } from "../components/format";
import type { TransactionCategory, TransactionDirection, TransactionFilters } from "../types";

export const TRANSACTION_CATEGORIES: { id: TransactionCategory; label: string }[] = [
  { id: "all", label: "All activity" },
  { id: "deposit", label: "Deposits" },
  { id: "payment", label: "Order payments" },
  { id: "refund", label: "Refunds" },
  { id: "other", label: "Adjustments" },
];

export const EMPTY_TRANSACTION_FILTERS: TransactionFilters = {
  category: "all",
  direction: "all",
  query: "",
};

type SpecificCategory = Exclude<TransactionCategory, "all">;

/** Maps a ledger `kind` to one of the customer-facing categories. */
export function transactionCategory(kind: string | null | undefined): SpecificCategory {
  const value = String(kind ?? "").toLowerCase();
  if (value.includes("deposit") || value.includes("topup") || value.includes("top-up")) {
    return "deposit";
  }
  if (value.includes("refund") || value.includes("reversal")) return "refund";
  if (value.includes("payment") || value.includes("purchase") || value === "order")
    return "payment";
  return "other";
}

/** Friendly label for the stored transaction kind. */
export function transactionKindLabel(kind: string | null | undefined): string {
  const value = String(kind ?? "").toLowerCase();
  if (value === "deposit") return "Deposit";
  if (value === "payment") return "Order payment";
  if (value === "refund") return "Refund";
  if (value === "admin_credit") return "Manual credit";
  if (value === "admin_debit") return "Manual debit";
  const titled = titleCaseKind(String(kind ?? ""));
  return titled || "Transaction";
}

export function transactionCategoryLabel(category: TransactionCategory): string {
  return TRANSACTION_CATEGORIES.find((item) => item.id === category)?.label ?? "All activity";
}

export function transactionDirection(transaction: Pick<Transaction, "amount">): "credit" | "debit" {
  return Number(transaction.amount) >= 0 ? "credit" : "debit";
}

/**
 * Wallet ledger rows are posted entries: a row only exists once the wallet
 * change was recorded by a database function, so its ledger status is posted.
 */
export function transactionStatusLabel(_transaction: Pick<Transaction, "kind">): string {
  return "Completed";
}

function searchHaystack(transaction: Transaction): string {
  return [
    transaction.description,
    transaction.kind,
    transactionKindLabel(transaction.kind),
    transactionCategoryLabel(transactionCategory(transaction.kind)),
    String(transaction.amount),
    formatTzs(transaction.amount),
    transaction.id,
    transaction.id.slice(0, 8),
    transaction.order_id ?? "",
    formatDate(transaction.created_at),
    formatDateTime(transaction.created_at),
  ]
    .join(" ")
    .toLowerCase();
}

export function matchesTransactionFilters(
  transaction: Transaction,
  filters: TransactionFilters,
): boolean {
  if (filters.category !== "all" && transactionCategory(transaction.kind) !== filters.category) {
    return false;
  }
  if (filters.direction !== "all" && transactionDirection(transaction) !== filters.direction) {
    return false;
  }
  const query = filters.query.trim().toLowerCase();
  if (!query) return true;
  const haystack = searchHaystack(transaction);
  return query.split(/\s+/).every((token) => haystack.includes(token));
}

export function sortTransactionsNewestFirst(transactions: readonly Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    const diff = Date.parse(b.created_at) - Date.parse(a.created_at);
    return Number.isNaN(diff) ? 0 : diff;
  });
}

export function filterTransactions(
  transactions: readonly Transaction[],
  filters: TransactionFilters,
): Transaction[] {
  return sortTransactionsNewestFirst(transactions).filter((transaction) =>
    matchesTransactionFilters(transaction, filters),
  );
}

export function countTransactionsByCategory(
  transactions: readonly Transaction[],
): Record<TransactionCategory, number> {
  const counts: Record<TransactionCategory, number> = {
    all: transactions.length,
    deposit: 0,
    payment: 0,
    refund: 0,
    other: 0,
  };
  for (const transaction of transactions) {
    counts[transactionCategory(transaction.kind)] += 1;
  }
  return counts;
}

export function summarizeTransactions(transactions: readonly Transaction[]) {
  let credits = 0;
  let debits = 0;
  for (const transaction of transactions) {
    const amount = Number(transaction.amount) || 0;
    if (amount >= 0) credits += amount;
    else debits += Math.abs(amount);
  }
  return { count: transactions.length, credits, debits, net: credits - debits };
}

function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

/** Serialises the currently visible ledger rows into an Excel-friendly CSV. */
export function transactionsToCsv(transactions: readonly Transaction[]): string {
  const header = [
    "Date",
    "Type",
    "Category",
    "Direction",
    "Amount TZS",
    "Status",
    "Reference",
    "Order ID",
    "Description",
  ];
  const rows = transactions.map((transaction) => [
    formatDateTime(transaction.created_at),
    transactionKindLabel(transaction.kind),
    transactionCategoryLabel(transactionCategory(transaction.kind)),
    transactionDirection(transaction) === "credit" ? "Money in" : "Money out",
    Number(transaction.amount) || 0,
    transactionStatusLabel(transaction),
    transaction.id,
    transaction.order_id ?? "",
    transaction.description,
  ]);
  return [header, ...rows].map((row) => row.map((cell) => csvCell(cell)).join(",")).join("\n");
}
