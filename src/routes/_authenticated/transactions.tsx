import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { accountQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { TransactionList } from "@/components/marketplace/payments/wallet-view";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
export const Route = createFileRoute("/_authenticated/transactions")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  head: () =>
    head(
      "My transactions",
      "Review your TECHFIX UNLOCKER HUB wallet deposits, payments and refunds.",
    ),
  component: Transactions,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function Transactions() {
  const { data: a } = useSuspenseQuery(accountQuery);
  const [search, setSearch] = useState("");
  const list = a.transactions.filter((t) =>
    t.description.toLowerCase().includes(search.toLowerCase()),
  );
  function download() {
    const csv =
      "Date,Type,Amount TZS,Description\n" +
      list
        .map((t) =>
          [t.created_at, t.kind, t.amount, `"${t.description.replaceAll('"', '""')}"`].join(","),
        )
        .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const el = document.createElement("a");
    el.href = url;
    el.download = "techfix-transactions.csv";
    el.click();
    URL.revokeObjectURL(url);
  }
  return (
    <AccountLayout admin={a.isAdmin}>
      <div className="account-title">
        <div>
          <h1>My transactions</h1>
          <p>Deposits, order payments and refunds.</p>
        </div>
        <Button variant="outline" size="sm" onClick={download}>
          <Download />
          Export
        </Button>
      </div>
      <label className="search-field mb-5">
        <Search />
        <input
          aria-label="Search transactions"
          placeholder="Search transactions"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="panel">
        <TransactionList transactions={list} />
      </div>
    </AccountLayout>
  );
}
