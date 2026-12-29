import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Download, Printer, ReceiptText } from "lucide-react";
import { accountQuery } from "@/lib/queries";
import { head, money, statusLabel, type Order } from "@/lib/marketplace";
import { useSession } from "@/components/marketplace/login/session";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";

export const Route = createFileRoute("/_authenticated/invoices")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  head: () => head("My invoices", "View and print invoices for your TECHFIX UNLOCKER HUB orders."),
  component: Invoices,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function invoiceNumber(order: Order) {
  return `INV-${String(order.order_no).padStart(6, "0")}`;
}

function Invoices() {
  const { data: account } = useSuspenseQuery(accountQuery);
  const { user } = useSession();
  const [selected, setSelected] = useState<Order | null>(null);
  const paid = account.orders.filter((order) => order.amount > 0 && order.status !== "cancelled");
  const total = paid.reduce((sum, order) => sum + order.amount, 0);

  return (
    <AccountLayout admin={account.isAdmin}>
      <div className="account-title">
        <div>
          <h1>My invoices</h1>
          <p>One invoice for every paid order.</p>
        </div>
        <ReceiptText className="text-primary" />
      </div>

      <div className="panel">
        <div className="invoice-summary">
          <div>
            <small>Invoices</small>
            <strong>{paid.length}</strong>
          </div>
          <div>
            <small>Total paid</small>
            <strong>{money(total)}</strong>
          </div>
          <div>
            <small>Wallet balance</small>
            <strong>{money(account.wallet?.available ?? 0)}</strong>
          </div>
        </div>
        {paid.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6">
            No invoices yet. Your paid orders appear here.
          </p>
        ) : (
          <div className="invoice-list">
            {paid.map((order) => (
              <div className="invoice-row" key={order.id}>
                <span className="invoice-icon">
                  <ReceiptText />
                </span>
                <div>
                  <strong>{invoiceNumber(order)}</strong>
                  <small>{order.service_name}</small>
                </div>
                <span className="invoice-date">
                  {new Date(order.created_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <span className="invoice-amount">{money(order.amount)}</span>
                <Button variant="outline" size="sm" onClick={() => setSelected(order)}>
                  <Download />
                  View
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="invoice-dialog">
          {selected && (
            <>
              <div className="invoice-sheet">
                <div className="invoice-sheet-head">
                  <div>
                    <p className="invoice-brand">
                      TECHFIX<span>UNLOCKER</span> HUB
                    </p>
                    <p className="invoice-muted">Professional GSM services · Tanzania</p>
                  </div>
                  <div className="invoice-sheet-title">
                    <DialogTitle>Invoice</DialogTitle>
                    <DialogDescription>{invoiceNumber(selected)}</DialogDescription>
                  </div>
                </div>
                <div className="invoice-sheet-meta">
                  <div>
                    <small>Billed to</small>
                    <strong>{account.profile?.display_name ?? "Customer"}</strong>
                    <span>{user?.email ?? ""}</span>
                  </div>
                  <div>
                    <small>Date</small>
                    <strong>{new Date(selected.created_at).toLocaleDateString("en-GB")}</strong>
                    <span>Order #{selected.order_no}</span>
                  </div>
                  <div>
                    <small>Status</small>
                    <strong>{statusLabel(selected.status)}</strong>
                    <span>Paid from wallet</span>
                  </div>
                </div>
                <table className="invoice-table">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Delivery</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{selected.service_name}</td>
                      <td>{selected.category === "rental" ? "Tool rental" : "Service order"}</td>
                      <td>{money(selected.amount)}</td>
                    </tr>
                  </tbody>
                </table>
                <div className="invoice-total">
                  <span>Total paid</span>
                  <strong>{money(selected.amount)}</strong>
                </div>
                <p className="invoice-muted">
                  Payment settled from your TECHFIX UNLOCKER HUB wallet in TZS. Keep this invoice for
                  your records.
                </p>
              </div>
              <div className="invoice-actions">
                <Button className="gold-button" onClick={() => window.print()}>
                  <Printer />
                  Print or save PDF
                </Button>
                <Button variant="outline" onClick={() => setSelected(null)}>
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AccountLayout>
  );
}
