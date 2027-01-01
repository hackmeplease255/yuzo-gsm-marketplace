import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { accountQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { TransactionList } from "@/components/marketplace/payments/transactions/TransactionList";
import {
  filterTransactions,
  sortTransactionsNewestFirst,
} from "@/components/marketplace/payments/transactions/transactionFilters";
import type { TransactionDirection } from "@/components/marketplace/payments/types";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";

export const Route = createFileRoute("/_authenticated/transactions")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  head: () =>
    head(
      "My transactions",
      "Review your TECHFIX UNLOCKER HUB wallet top-ups, order payments and refunds.",
    ),
  component: Transactions,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

const DIRECTION_TABS: { id: TransactionDirection; label: string }[] = [
  { id: "all", label: "All" },
  { id: "credit", label: "Credits" },
  { id: "debit", label: "Debits" },
];

function Transactions() {
  const { data: a } = useSuspenseQuery(accountQuery);
  const [direction, setDirection] = useState<TransactionDirection>("all");
  const [query, setQuery] = useState("");

  // The full ledger is sorted newest first. "Balance after" is then walked
  // backwards from the real current wallet balance, so it stays accurate even
  // while a status tab or search is active.
  const ledger = useMemo(() => sortTransactionsNewestFirst(a.transactions), [a.transactions]);
  const balanceAfterById = useMemo(() => {
    const map: Record<string, number> = {};
    let running = Number(a.wallet?.available ?? 0);
    for (const transaction of ledger) {
      map[transaction.id] = running;
      running -= Number(transaction.amount) || 0;
    }
    return map;
  }, [a.wallet?.available, ledger]);

  const counts = useMemo(() => {
    let credit = 0;
    let debit = 0;
    for (const transaction of ledger) {
      if ((Number(transaction.amount) || 0) >= 0) credit += 1;
      else debit += 1;
    }
    return { all: ledger.length, credit, debit };
  }, [ledger]);

  const list = useMemo(
    () => filterTransactions(a.transactions, { category: "all", direction, query }),
    [a.transactions, direction, query],
  );

  return (
    <AccountLayout admin={a.isAdmin}>
      <section className="tx-hero" aria-labelledby="tx-title">
        <div className="tx-hero-top">
          <div className="tx-hero-title-wrap">
            <h1 id="tx-title">Wallet transactions</h1>
          </div>
          <label className="search-field">
            <Search aria-hidden="true" />
            <input
              aria-label="Search transactions"
              placeholder="Search by ID, source or label"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div className="tx-filters" role="tablist" aria-label="Transaction direction">
          {DIRECTION_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={direction === tab.id}
              className={`tx-filter${direction === tab.id ? " is-active" : ""}`}
              onClick={() => setDirection(tab.id)}
            >
              {tab.label} <span>{counts[tab.id]}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="panel tx-list-panel tx-ledger-panel">
        <div className="tx-ledger-head" aria-hidden="true">
          <span>Transaction</span>
          <span>Date</span>
          <span>Amount</span>
          <span>Balance after</span>
        </div>
        <TransactionList
          transactions={list}
          groupByDay
          balanceAfterById={balanceAfterById}
          emptyMessage="No transactions match these filters. Try clearing your search."
        />
      </div>
    </AccountLayout>
  );
}
