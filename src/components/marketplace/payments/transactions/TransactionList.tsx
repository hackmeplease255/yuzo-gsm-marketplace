import { ArrowDownLeft, ArrowUpRight, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { Transaction } from "@/lib/marketplace";
import {
  formatDate,
  formatDateTime,
  formatReference,
  formatSignedAmount,
  formatTzs,
} from "../components/format";
import { StatusPill } from "../components/StatusPill";
import {
  transactionCategory,
  transactionDirection,
  transactionKindLabel,
  transactionStatusLabel,
} from "./transactionFilters";
import "../styles/payments.css";
import "./styles/transactions.css";

function TransactionIcon({ kind }: { kind: string }) {
  switch (transactionCategory(kind)) {
    case "deposit":
      return <ArrowDownLeft size={18} aria-hidden="true" />;
    case "payment":
      return <ArrowUpRight size={18} aria-hidden="true" />;
    case "refund":
      return <RotateCcw size={18} aria-hidden="true" />;
    default:
      return <SlidersHorizontal size={18} aria-hidden="true" />;
  }
}

/** Short ledger title, matching UnlockRapide's Order / Refund / Top-up labels. */
function ledgerTitle(kind: string | null | undefined) {
  switch (transactionCategory(kind)) {
    case "deposit":
      return "Top-up";
    case "payment":
      return "Order";
    case "refund":
      return "Refund";
    default:
      return transactionKindLabel(kind);
  }
}

function dayHeading(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const prefix = sameDay(date, today) ? "Today · " : sameDay(date, yesterday) ? "Yesterday · " : "";
  return `${prefix}${date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })}`;
}

function timeOnly(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export type TransactionListProps = {
  transactions: readonly Transaction[];
  emptyMessage?: string;
  /** Hides the reference/order metadata when space is tight. */
  compact?: boolean;
  /** Groups rows by calendar day with a count heading (transactions page). */
  groupByDay?: boolean;
  /**
   * When supplied, rows render as the UnlockRapide-style ledger table with a
   * Date, Amount and Balance after column. Values are derived from the real
   * wallet balance and posted transactions; missing entries show a dash.
   */
  balanceAfterById?: Readonly<Record<string, number>>;
};

/**
 * Customer-friendly wallet ledger list. Every row shows the real description,
 * type, reference, timestamp, posted status and signed TZS amount.
 */
export function TransactionList({
  transactions,
  emptyMessage = "No transactions yet.",
  compact = false,
  groupByDay = false,
  balanceAfterById,
}: TransactionListProps) {
  if (!transactions.length) {
    return <div className="pay-empty">{emptyMessage}</div>;
  }

  const tableMode = groupByDay && Boolean(balanceAfterById);

  function renderRows(rows: readonly Transaction[]) {
    if (tableMode) {
      return (
        <ul className="tx-ledger-rows">
          {rows.map((transaction) => {
            const direction = transactionDirection(transaction);
            const isCredit = direction === "credit";
            const amount = Number(transaction.amount) || 0;
            const balanceAfter = balanceAfterById?.[transaction.id];
            const category = transactionCategory(transaction.kind);
            return (
              <li
                key={transaction.id}
                className={`tx-ledger-row tx-ledger-row--${direction}`}
                data-testid="transaction-row"
                data-kind={transaction.kind}
              >
                <span className={`tx-ledger-icon tx-ledger-icon--${category}`}>
                  <TransactionIcon kind={transaction.kind} />
                </span>
                <span className="tx-ledger-main">
                  <span className="tx-ledger-title">{ledgerTitle(transaction.kind)}</span>
                  <span className="tx-ledger-meta">
                    <span>Transaction #{formatReference(transaction.id, 5)}</span>
                    {transaction.order_id ? (
                      <>
                        <i aria-hidden="true">·</i>
                        <span>Order #{formatReference(transaction.order_id, 6)}</span>
                      </>
                    ) : (
                      transaction.description && (
                        <>
                          <i aria-hidden="true">·</i>
                          <span>{transaction.description}</span>
                        </>
                      )
                    )}
                  </span>
                </span>
                <span className="tx-ledger-date">
                  <time dateTime={transaction.created_at}>{timeOnly(transaction.created_at)}</time>
                </span>
                <strong className={`tx-ledger-amount${isCredit ? " is-credit" : " is-debit"}`}>
                  {isCredit ? `+ ${formatTzs(amount)}` : `− ${formatTzs(Math.abs(amount))}`}
                </strong>
                <span className="tx-ledger-balance">
                  <small>Balance after</small>
                  <strong>
                    {typeof balanceAfter === "number" ? formatTzs(balanceAfter) : "—"}
                  </strong>
                </span>
              </li>
            );
          })}
        </ul>
      );
    }

    return (
      <ul className="pay-tx-list">
        {rows.map((transaction) => {
          const direction = transactionDirection(transaction);
          const isCredit = direction === "credit";
          return (
            <li
              key={transaction.id}
              className={`pay-tx-row pay-tx-row--${direction}`}
              data-testid="transaction-row"
              data-kind={transaction.kind}
            >
              <span className={`pay-tx-icon pay-tx-icon--${transactionCategory(transaction.kind)}`}>
                <TransactionIcon kind={transaction.kind} />
              </span>
              <div className="pay-tx-main">
                <p className="pay-tx-desc">{transaction.description}</p>
                <p className="pay-tx-meta">
                  <span>{transactionKindLabel(transaction.kind)}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={transaction.created_at}>
                    {formatDateTime(transaction.created_at)}
                  </time>
                  {!compact && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Ref {formatReference(transaction.id)}</span>
                    </>
                  )}
                  {!compact && transaction.order_id && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Order {formatReference(transaction.order_id, 6)}</span>
                    </>
                  )}
                </p>
              </div>
              <div className="pay-tx-side">
                <strong className={isCredit ? "pay-tx-credit" : "pay-tx-debit"}>
                  {formatSignedAmount(Number(transaction.amount) || 0)}
                </strong>
                <StatusPill tone={isCredit ? "success" : "neutral"}>
                  {transactionStatusLabel(transaction)}
                </StatusPill>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  if (!groupByDay) return renderRows(transactions);

  const groups = new Map<string, Transaction[]>();
  for (const transaction of transactions) {
    const date = new Date(transaction.created_at);
    const key = Number.isNaN(date.getTime()) ? "unknown" : date.toDateString();
    groups.set(key, [...(groups.get(key) ?? []), transaction]);
  }

  if (tableMode) {
    return (
      <div className="tx-ledger-groups">
        {Array.from(groups.entries()).map(([key, rows]) => (
          <section className="tx-ledger-group" key={key}>
            <div className="tx-ledger-day-head">
              <span>{dayHeading(rows[0]!.created_at)}</span>
              <small>
                {rows.length} {rows.length === 1 ? "transaction" : "transactions"}
              </small>
            </div>
            {renderRows(rows)}
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="pay-tx-groups">
      {Array.from(groups.entries()).map(([key, rows]) => (
        <section className="pay-tx-group" key={key}>
          <div className="pay-tx-day-head">
            <span>{dayHeading(rows[0]!.created_at)}</span>
            <small>
              {rows.length} {rows.length === 1 ? "transaction" : "transactions"} ·{" "}
              {formatDate(rows[0]!.created_at)}
            </small>
          </div>
          {renderRows(rows)}
        </section>
      ))}
    </div>
  );
}
