import { useMemo, useState } from "react";
import { CreditCard, Landmark, Printer, ReceiptText, Search, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { DepositLike } from "@/components/marketplace/payments/types";
import { formatReference } from "@/components/marketplace/payments/components/format";
import {
  methodLabel,
  methodOption,
} from "@/components/marketplace/payments/payment-methods/methods";
import { money } from "@/lib/marketplace";
import "./styles/invoices.css";

type InvoiceFilter = "all" | "paid" | "pending" | "failed" | "cancelled";

type InvoiceStatus = {
  bucket: Exclude<InvoiceFilter, "all">;
  label: string;
  tone: "success" | "pending" | "danger" | "neutral";
  note: string;
};

function invoiceStatus(status: string): InvoiceStatus {
  switch (status) {
    case "approved":
      return {
        bucket: "paid",
        label: "Paid",
        tone: "success",
        note: "Amount credited",
      };
    case "pending":
      return {
        bucket: "pending",
        label: "Pending",
        tone: "pending",
        note: "Awaiting confirmation",
      };
    case "cancelled":
      return {
        bucket: "cancelled",
        label: "Cancelled",
        tone: "neutral",
        note: "Amount not credited",
      };
    default:
      return {
        bucket: "failed",
        label: "Failed",
        tone: "danger",
        note: "Amount not credited",
      };
  }
}

function invoiceNumber(deposit: DepositLike) {
  return `#${formatReference(deposit.id, 6)}`;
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

function shortDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function shortTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function fullDateTime(value: string | null | undefined) {
  if (!value) return "Not reviewed yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const FILTERS: { id: InvoiceFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "paid", label: "Paid" },
  { id: "pending", label: "Pending" },
  { id: "failed", label: "Failed" },
  { id: "cancelled", label: "Cancelled" },
];

export type InvoicesViewProps = {
  deposits: readonly DepositLike[];
  profileName: string;
  email: string;
};

/**
 * Customer invoices built only from real deposit_requests rows. An invoice is
 * marked Paid only when the deposit row is approved; pending, rejected and
 * cancelled requests never show as credited.
 */
export function InvoicesView({ deposits, profileName, email }: InvoicesViewProps) {
  const [filter, setFilter] = useState<InvoiceFilter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<DepositLike | null>(null);

  const sorted = useMemo(
    () => [...deposits].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
    [deposits],
  );

  const counts = useMemo(() => {
    const next: Record<InvoiceFilter, number> = {
      all: sorted.length,
      paid: 0,
      pending: 0,
      failed: 0,
      cancelled: 0,
    };
    for (const deposit of sorted) next[invoiceStatus(deposit.status).bucket] += 1;
    return next;
  }, [sorted]);

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sorted.filter((deposit) => {
      const status = invoiceStatus(deposit.status);
      if (filter !== "all" && status.bucket !== filter) return false;
      if (!needle) return true;
      const haystack = [
        invoiceNumber(deposit),
        deposit.reference,
        deposit.method,
        methodLabel(deposit.method),
        status.label,
        status.note,
        String(deposit.amount),
        money(deposit.amount),
        shortDate(deposit.created_at),
      ]
        .join(" ")
        .toLowerCase();
      return needle.split(/\s+/).every((token) => haystack.includes(token));
    });
  }, [filter, query, sorted]);

  const groups = useMemo(() => {
    const map = new Map<string, DepositLike[]>();
    for (const deposit of list) {
      const date = new Date(deposit.created_at);
      const key = Number.isNaN(date.getTime()) ? "unknown" : date.toDateString();
      map.set(key, [...(map.get(key) ?? []), deposit]);
    }
    return map;
  }, [list]);

  return (
    <>
      <section className="inv-hero" aria-labelledby="inv-title">
        <div className="inv-hero-top">
          <div className="inv-hero-title">
            <h1 id="inv-title">My invoices</h1>
            <span className="inv-hero-mark" aria-hidden="true">
              <ReceiptText />
            </span>
          </div>
          <label className="inv-search">
            <Search aria-hidden="true" />
            <input
              aria-label="Search invoices"
              placeholder="Search by ID or reference"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div className="inv-tabs" role="tablist" aria-label="Invoice status">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={`inv-tab${filter === item.id ? " is-active" : ""}`}
              onClick={() => setFilter(item.id)}
            >
              {item.label} <span>{counts[item.id]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="inv-table" aria-label="Invoices">
        <div className="inv-table-head">
          <span>Invoice</span>
          <span>Requested</span>
          <span>Status</span>
          <span>Amount</span>
        </div>

        {Array.from(groups.entries()).map(([day, rows]) => (
          <div className="inv-day" key={day}>
            <div className="inv-day-head">
              <span>{dayHeading(rows[0]!.created_at)}</span>
              <small>
                {rows.length} {rows.length === 1 ? "invoice" : "invoices"}
              </small>
            </div>
            {rows.map((deposit) => {
              const status = invoiceStatus(deposit.status);
              const option = methodOption(deposit.method);
              const tone = option?.tone ?? "bank";
              return (
                <button
                  key={deposit.id}
                  type="button"
                  className="inv-row"
                  onClick={() => setSelected(deposit)}
                  aria-label={`Invoice ${invoiceNumber(deposit)}, ${status.label}, ${money(deposit.amount)}`}
                >
                  <span className="inv-cell-invoice">
                    <span className={`inv-method-icon inv-method-icon--${tone}`} aria-hidden="true">
                      {option?.tone === "bank" ? (
                        <Landmark />
                      ) : option?.tone === "card" ? (
                        <CreditCard />
                      ) : (
                        <Smartphone />
                      )}
                    </span>
                    <span className="inv-invoice-copy">
                      <strong>Invoice {invoiceNumber(deposit)}</strong>
                      <small>
                        {methodLabel(deposit.method)} · Reference {deposit.reference}
                      </small>
                    </span>
                  </span>
                  <span className="inv-cell-requested">
                    <strong>{shortTime(deposit.created_at)}</strong>
                    <small>{shortDate(deposit.created_at)}</small>
                  </span>
                  <span className="inv-cell-status">
                    <span className={`inv-pill inv-pill--${status.tone}`}>{status.label}</span>
                  </span>
                  <span className="inv-cell-amount">
                    <strong>{money(deposit.amount)}</strong>
                    <small>{status.note}</small>
                  </span>
                </button>
              );
            })}
          </div>
        ))}

        {list.length === 0 && (
          <div className="inv-empty">
            <ReceiptText aria-hidden="true" />
            <div>
              <strong>
                {sorted.length === 0 ? "No invoices yet" : "No invoices match these filters"}
              </strong>
              <p>
                {sorted.length === 0
                  ? "Your wallet top-up requests will appear here after you start a payment."
                  : "Try another status tab or clear the search."}
              </p>
            </div>
          </div>
        )}
      </section>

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
                    <DialogDescription>Invoice {invoiceNumber(selected)}</DialogDescription>
                  </div>
                </div>
                <div className="invoice-sheet-meta">
                  <div>
                    <small>Billed to</small>
                    <strong>{profileName || "Customer"}</strong>
                    <span>{email}</span>
                  </div>
                  <div>
                    <small>Requested</small>
                    <strong>{shortDate(selected.created_at)}</strong>
                    <span>{shortTime(selected.created_at)}</span>
                  </div>
                  <div>
                    <small>Status</small>
                    <strong>{invoiceStatus(selected.status).label}</strong>
                    <span>{invoiceStatus(selected.status).note}</span>
                  </div>
                </div>
                <table className="invoice-table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Method</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        Wallet top-up
                        <br />
                        <span className="invoice-muted">Reference {selected.reference}</span>
                      </td>
                      <td>{methodLabel(selected.method)}</td>
                      <td>{money(selected.amount)}</td>
                    </tr>
                  </tbody>
                </table>
                <div className="invoice-total">
                  <span>
                    {selected.status === "approved" ? "Total credited" : "Requested amount"}
                  </span>
                  <strong>{money(selected.amount)}</strong>
                </div>
                <p className="invoice-muted">
                  {selected.status === "approved"
                    ? `Verified and credited to your wallet. Confirmed ${fullDateTime(selected.reviewed_at)}.`
                    : selected.status === "pending"
                      ? "This top-up is still waiting for confirmation. Your wallet is not credited yet."
                      : `This top-up request was not credited. Reviewed ${fullDateTime(selected.reviewed_at)}.`}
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
    </>
  );
}
