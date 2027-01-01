import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { servicesQuery } from "@/lib/queries";
import { head, type Order, type Transaction } from "@/lib/marketplace";
import { DashboardView } from "@/components/marketplace/customer-dashboard";
import { OrdersView } from "@/components/marketplace/customer-orders";
import { WalletView } from "@/components/marketplace/payments/wallet/WalletView";
import { TransactionList } from "@/components/marketplace/payments/transactions/TransactionList";
import type { DepositLike } from "@/components/marketplace/payments/types";
import type { DepositCheckResult } from "@/components/marketplace/payments/hooks/useDepositPolling";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
export const Route = createFileRoute("/demo")({
  validateSearch: (s: Record<string, unknown>): { view?: string } =>
    typeof s["view"] === "string" ? { view: s["view"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    head(
      "Explore the account demo",
      "Preview the TECHFIX UNLOCKER HUB dashboard, live rental countdowns, order tracking and wallet without real transactions.",
    ),
  component: Demo,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function Demo() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { view = "dashboard" } = Route.useSearch();
  const orders = useMemo<Order[]>(() => {
    const statuses = [
      "claim",
      "success",
      "success",
      "success",
      "success",
      "success",
      "rejected",
      "cancelled",
      "refunded",
      "success",
      "success",
      "success",
    ];
    return statuses.map((status, i) => {
      const s =
        services.find(
          (s) =>
            s.slug ===
            (i % 3 === 0
              ? "cerberus-rent-12h"
              : i % 3 === 1
                ? "unlocktool-rent-6h"
                : "tsm-rent-3h"),
        ) ?? services[0];
      if (!s) throw new Error("Demo service unavailable");
      const date = new Date(Date.now() - i * 4 * 3600000).toISOString();
      return {
        id: `demo-${i}`,
        order_no: 395561 - i * 31,
        user_id: "demo",
        service_id: s.id,
        service_name: s.name,
        category: s.category,
        amount: s.price,
        status: status ?? "success",
        imei: status === "rejected" ? "356938035643809" : null,
        note: `Demo order — no real service was purchased.${status === "rejected" ? "\nReference device: demo handset." : ""}`,
        admin_reply:
          status === "rejected"
            ? "No free Cerberus access was available at that moment. The amount was returned to your wallet automatically."
            : null,
        expires_at:
          status === "success" && i < 5
            ? new Date(Date.now() + (10 * 3600 + 39 * 60 - i * 1800) * 1000).toISOString()
            : null,
        created_at: date,
        updated_at: date,
        history: [
          { status: "pending", at: date, label: "Demo order placed" },
          {
            status: status ?? "success",
            at: date,
            label: status === "claim" ? "Demo claim in progress" : "Demo status updated",
          },
        ],
      };
    });
  }, [services]);
  const tx = useMemo<Transaction[]>(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        id: `demo-tx-${i}`,
        user_id: "demo",
        kind: i === 0 ? "refund" : i === 6 ? "deposit" : "payment",
        amount: i === 0 ? 2836 : i === 6 ? 100232 : -2836,
        description:
          i === 0 ? "Order refund" : i === 6 ? "Demo deposit via M-Pesa" : "Order payment",
        order_id: null,
        created_at: new Date(Date.now() - i * 3600000).toISOString(),
      })),
    [],
  );
  const wallet = {
    user_id: "demo",
    available: 44266,
    locked: 0,
    total_deposits: 100232,
    total_spent: 55966,
  };
  const demoDeposits = useMemo<DepositLike[]>(() => {
    const now = Date.now();
    const at = (hoursAgo: number) => new Date(now - hoursAgo * 3600000).toISOString();
    return [
      {
        id: "demo-pending-processing",
        amount: 10000,
        method: "M-Pesa",
        reference: "DEMO-MPESA-CONFIRMING",
        status: "pending",
        created_at: at(0.25),
        reviewed_at: null,
      },
      {
        id: "demo-pending-waiting",
        amount: 5000,
        method: "Airtel Money",
        reference: "DEMO-AIRTEL-WAITING",
        status: "pending",
        created_at: at(0.5),
        reviewed_at: null,
      },
      {
        id: "demo-pending-cancelled",
        amount: 25000,
        method: "Card",
        reference: "DEMO-CARD-CANCELLED",
        status: "pending",
        created_at: at(1.5),
        reviewed_at: null,
      },
      {
        id: "demo-pending-verify",
        amount: 15000,
        method: "Bank transfer",
        reference: "DEMO-BANK-VERIFY",
        status: "pending",
        created_at: at(2),
        reviewed_at: null,
      },
      {
        id: "demo-approved",
        amount: 100232,
        method: "M-Pesa",
        reference: "DEMO-MPESA-APPROVED",
        status: "approved",
        created_at: at(24),
        reviewed_at: at(23.8),
      },
      {
        id: "demo-rejected",
        amount: 4000,
        method: "Card",
        reference: "DEMO-CARD-FAILED",
        status: "rejected",
        created_at: at(30),
        reviewed_at: at(29.9),
      },
    ];
  }, []);
  const demoProviderResults = useMemo<Record<string, DepositCheckResult>>(
    () => ({
      "demo-pending-processing": {
        depositStatus: "pending",
        providerStatus: "COMPLETED",
        message: "",
      },
      "demo-pending-cancelled": {
        depositStatus: "pending",
        providerStatus: "CANCELLED",
        message: "The checkout session was cancelled before payment.",
      },
      "demo-pending-verify": {
        depositStatus: "pending",
        providerStatus: "NOT_FOUND",
        message: "Not found at provider",
      },
      "demo-approved": {
        depositStatus: "approved",
        providerStatus: "COMPLETED",
        message: "",
      },
      "demo-rejected": {
        depositStatus: "rejected",
        providerStatus: "FAILED",
        message: "The provider declined this payment.",
      },
    }),
    [],
  );
  return (
    <div className="container section">
      <div className="demo-banner">
        <span>Interactive demo · Sample data only. No real orders, balances or payments.</span>
        <Link to="/register" className="font-semibold">
          Create account →
        </Link>
      </div>
      <nav className="demo-tabs" aria-label="Demo account pages">
        {["dashboard", "orders", "wallet", "transactions"].map((v) => (
          <Link to="/demo" search={{ view: v }} key={v} className={view === v ? "active" : ""}>
            {v.charAt(0).toUpperCase() + v.slice(1)}
          </Link>
        ))}
      </nav>
      {view === "orders" ? (
        <>
          <div className="account-title">
            <div>
              <h1>My orders</h1>
              <p>Sample orders, tracking and live rental countdowns.</p>
            </div>
          </div>
          <OrdersView orders={orders} services={services} demo />
        </>
      ) : view === "wallet" ? (
        <WalletView
          wallet={wallet}
          deposits={demoDeposits}
          transactions={tx}
          demo
          demoProviderResults={demoProviderResults}
        />
      ) : view === "transactions" ? (
        <>
          <div className="account-title">
            <div>
              <h1>Wallet transactions</h1>
              <p>Sample ledger entries grouped by day.</p>
            </div>
          </div>
          <div className="panel tx-list-panel">
            <TransactionList transactions={tx} groupByDay />
          </div>
        </>
      ) : (
        <DashboardView
          name="GSM professional"
          wallet={wallet}
          orders={orders}
          transactions={tx}
          services={services}
          demo
        />
      )}
    </div>
  );
}
