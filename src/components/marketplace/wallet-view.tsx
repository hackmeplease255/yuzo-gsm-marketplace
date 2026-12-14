import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Wallet, LockKeyhole, ArrowDownLeft, ArrowUpRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { money, whatsapp, type Transaction } from "@/lib/marketplace";
import type { Tables } from "@/integrations/supabase/types";
export function TransactionList({ transactions }: { transactions: Transaction[] }) {
  return (
    <>
      {transactions.map((t) => (
        <div className="transaction-row" key={t.id}>
          <span className="flex gap-3 items-center">
            {t.amount > 0 ? (
              <ArrowDownLeft className="text-success" size={18} />
            ) : (
              <ArrowUpRight className="text-primary" size={18} />
            )}
            <span>
              {t.description}
              <small>
                {new Date(t.created_at).toLocaleString("en-GB")} · {t.kind}
              </small>
            </span>
          </span>
          <strong className={t.amount > 0 ? "credit" : ""}>
            {t.amount > 0 ? "+" : ""}
            {money(t.amount)}
          </strong>
        </div>
      ))}
      {!transactions.length && <div className="orders-empty">No transactions yet.</div>}
    </>
  );
}
export function WalletView({
  wallet,
  deposits,
  transactions,
}: {
  wallet: Tables<"wallets">;
  deposits: Tables<"deposit_requests">[];
  transactions: Transaction[];
}) {
  const [method, setMethod] = useState("M-Pesa");
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    toast("Fimi Pay is not connected yet. No payment was initiated or balance changed.");
  }
  return (
    <>
      <div className="account-title">
        <div>
          <h1>Wallet & balance</h1>
          <p>Your account funds, in Tanzanian shillings.</p>
        </div>
        <ShieldCheck className="text-primary" />
      </div>
      <div className="dashboard-stats">
        {[
          { label: "Available balance", value: wallet.available, Icon: Wallet },
          { label: "Locked balance", value: wallet.locked, Icon: LockKeyhole },
          { label: "Total deposits", value: wallet.total_deposits, Icon: ArrowDownLeft },
        ].map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-label">
              {s.label}
              <s.Icon />
            </div>
            <div className="stat-value">{money(s.value)}</div>
          </div>
        ))}
      </div>
      <div className="wallet-forms">
        <div className="panel">
          <div className="panel-title">
            <h3>Add balance</h3>
            <Wallet className="text-primary" size={18} />
          </div>
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="amount">Deposit amount (TZS)</label>
              <input
                id="amount"
                name="amount"
                type="number"
                min={1000}
                max={10000000}
                step={1}
                required
                placeholder="10,000"
              />
            </div>
            <div className="field">
              <label htmlFor="method">Payment method</label>
              <select id="method" value={method} onChange={(e) => setMethod(e.target.value)}>
                {["M-Pesa", "Tigo Pesa", "Airtel Money", "Bank transfer", "Other"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="notice">
              <strong>Fimi Pay</strong>
              <br />
              Online payments will be available once Fimi Pay is connected. Do not transfer funds
              from this preview.
              <br />
              <a
                className="text-link mt-2"
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello, please send verified ${method} payment instructions for adding balance.`)}`}
                target="_blank"
                rel="noreferrer"
              >
                Contact support →
              </a>
            </div>
            <div className="field">
              <label htmlFor="reference">Phone number</label>
              <input
                id="reference"
                name="phone"
                type="tel"
                required
                minLength={9}
                maxLength={20}
                placeholder="+255 7XX XXX XXX"
              />
            </div>
            <Button type="submit" className="w-full gold-button h-11" disabled={busy}>
              {busy ? "Submitting…" : "Continue with Fimi Pay"}
            </Button>
            <p className="text-[10px] text-muted-foreground mt-3 leading-5">
              Fimi Pay is not connected yet. This preview does not initiate payments or add funds.
            </p>
          </form>
        </div>
        <div className="panel">
          <div className="panel-title">
            <h3>Deposit requests</h3>
          </div>
          {deposits.map((d) => (
            <div className="transaction-row" key={d.id}>
              <span>
                {d.method}
                <small>
                  {d.reference} · {new Date(d.created_at).toLocaleDateString("en-GB")}
                </small>
              </span>
              <span className="text-right">
                <strong>{money(d.amount)}</strong>
                <small>
                  {d.status === "approved"
                    ? "Approved"
                    : d.status === "rejected"
                      ? "Rejected"
                      : "Pending review"}
                </small>
              </span>
            </div>
          ))}
          {!deposits.length && (
            <div className="orders-empty">Your submitted deposits will appear here.</div>
          )}
          <div className="metric-row mt-5">
            <span>Total spending</span>
            <strong>{money(wallet.total_spent)}</strong>
          </div>
        </div>
      </div>
      <div className="panel mt-6">
        <div className="panel-title">
          <h3>Recent transactions</h3>
          <Link to="/transactions" className="text-link">
            View all →
          </Link>
        </div>
        <TransactionList transactions={transactions.slice(0, 8)} />
      </div>
    </>
  );
}
