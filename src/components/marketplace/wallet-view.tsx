import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Wallet,
  LockKeyhole,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { money, whatsapp, type Transaction } from "@/lib/marketplace";
import type { Tables } from "@/integrations/supabase/types";
import {
  FIMIPAY_METHODS,
  type FimipayMethod,
  checkFimipayDeposit,
  startFimipayDeposit,
} from "@/lib/fimipay.functions";

const FIMIPAY_METHOD_SET = new Set<string>(FIMIPAY_METHODS);
const AMOUNT_PRESETS = [1000, 5000, 10000, 25000, 50000, 100000] as const;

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

function depositStatusLabel(status: string) {
  return status === "approved"
    ? "Approved"
    : status === "rejected"
      ? "Not completed"
      : "Waiting for payment";
}

export function WalletView({
  wallet,
  deposits,
  transactions,
  demo = false,
}: {
  wallet: Tables<"wallets">;
  deposits: Tables<"deposit_requests">[];
  transactions: Transaction[];
  demo?: boolean;
}) {
  const [method, setMethod] = useState<FimipayMethod>("M-Pesa");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<{ amount: number } | null>(null);
  const [pendingMessage, setPendingMessage] = useState("");
  const [pollIds, setPollIds] = useState<string[]>([]);
  const startedPolling = useRef(false);
  const qc = useQueryClient();
  const startDeposit = useServerFn(startFimipayDeposit);
  const checkDeposit = useServerFn(checkFimipayDeposit);
  const hosted = method === "Bank transfer" || method === "Card";

  // Resume tracking for recent pending FimiPay deposits or a checkout return.
  useEffect(() => {
    if (startedPolling.current || demo) return;
    startedPolling.current = true;
    const ids: string[] = [];
    const params = new URLSearchParams(window.location.search);
    const returnedId = params.get("deposit");
    for (const d of deposits) {
      if (d.status !== "pending" || !FIMIPAY_METHOD_SET.has(d.method)) continue;
      if (d.id === returnedId || Date.now() - Date.parse(d.created_at) < 2 * 60 * 60 * 1000) {
        ids.push(d.id);
      }
    }
    if (ids.length) {
      setPollIds(ids);
      setPendingMessage(
        "Confirming your Fimi Pay payment. Keep this page open. Your balance changes after Fimi Pay confirms the payment.",
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll FimiPay order status while any FimiPay deposit is pending.
  useEffect(() => {
    if (!pollIds.length) return;
    let cancelled = false;
    async function tick() {
      for (const id of pollIds) {
        try {
          const r = await checkDeposit({ data: { id } });
          if (cancelled) return;
          if (r.depositStatus === "approved") {
            const deposit = deposits.find((item) => item.id === id);
            setSuccess({ amount: deposit?.amount ?? Math.max(0, Number(amount)) });
            toast.success("Payment received. Your wallet is updated.");
            setPendingMessage("");
          } else if (r.depositStatus === "rejected") {
            toast.error(r.message || "The payment was not completed. You can try again.");
            setPendingMessage("");
          }
          const finished = r.depositStatus !== "pending" || r.providerStatus === "NOT_FOUND";
          if (finished) {
            setPollIds((prev) => prev.filter((x) => x !== id));
            await qc.invalidateQueries({ queryKey: ["account"] });
            if (r.providerStatus === "NOT_FOUND") setPendingMessage("");
          }
        } catch {
          /* transient error: keep polling */
        }
      }
    }
    const timer = window.setInterval(() => void tick(), 4000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [pollIds, checkDeposit, qc, deposits, amount]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const amountValue = Math.round(Number(amount));
    if (!Number.isFinite(amountValue) || amountValue < 1000 || amountValue > 10000000) {
      toast.error("Enter a deposit amount between 1,000 and 10,000,000 TZS.");
      return;
    }
    if (!hosted && !phone.trim()) {
      toast.error("Enter the mobile money phone number.");
      return;
    }
    setBusy(true);
    try {
      const r = await startDeposit({
        data: {
          amount: amountValue,
          phone: hosted ? "0700000000" : phone.trim(),
          method,
        },
      });
      if (r.gatewayUrl) {
        window.location.assign(r.gatewayUrl);
        return;
      }
      setPendingMessage(
        `Payment request sent to ${r.phone}. Check your phone now and approve the payment with your PIN. Keep this page open.`,
      );
      setPollIds((prev) => Array.from(new Set([...prev, r.depositId])));
      await qc.invalidateQueries({ queryKey: ["account"] });
      toast.success("Check your phone to approve the payment.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to start the payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="account-title">
        <div>
          <h1>Wallet & balance</h1>
          <p>
            {demo
              ? "Sample wallet data for the interactive demo."
              : "Your account funds, in Tanzanian shillings."}
          </p>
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
          {demo ? (
            <>
              <div className="notice">
                <strong>Demo preview</strong>
                <br />
                Adding balance is disabled in the demo. Create an account to deposit with Fimi Pay
                and place real orders.
              </div>
              <Button asChild className="w-full gold-button h-11 mt-4">
                <Link to="/register">
                  Create an account
                  <ArrowUpRight />
                </Link>
              </Button>
            </>
          ) : (
            <>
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
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="amount-presets" role="group" aria-label="Deposit amount presets">
              {AMOUNT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={Number(amount) === preset ? "active" : ""}
                  onClick={() => setAmount(String(preset))}
                >
                  {money(preset)}
                </button>
              ))}
            </div>
            <div className="field">
              <label>Payment method</label>
              <div className="method-grid" role="group" aria-label="Payment method">
                {FIMIPAY_METHODS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`method-chip${method === item ? " active" : ""}`}
                    aria-pressed={method === item}
                    onClick={() => setMethod(item)}
                  >
                    <strong>{item}</strong>
                    <small>
                      {item === "Bank transfer" || item === "Card"
                        ? "Secure Fimi Pay checkout"
                        : "Phone prompt"}
                    </small>
                  </button>
                ))}
              </div>
            </div>
            <div className="notice">
              <strong>Fimi Pay</strong>
              <br />
              {hosted
                ? "You will go to the secure Fimi Pay checkout page to pay by card or bank transfer. Your balance is added after Fimi Pay confirms the payment."
                : "Enter your mobile money number. Fimi Pay sends a payment prompt to your phone. Approve it with your PIN. Your balance is added after confirmation."}
              <br />
              <a
                className="text-link mt-2"
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                  `Hello, I need help with a Fimi Pay deposit. Payment method: ${method}.`,
                )}`}
                target="_blank"
                rel="noreferrer"
              >
                Contact support →
              </a>
            </div>
            {!hosted && (
              <div className="field">
                <label htmlFor="reference">Mobile money phone number</label>
                <input
                  id="reference"
                  name="phone"
                  type="tel"
                  required
                  minLength={9}
                  maxLength={20}
                  placeholder="+255 7XX XXX XXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            )}
            <div className="deposit-summary">
              <div>
                <span>Amount to balance</span>
                <strong>{money(Math.max(0, Math.round(Number(amount) || 0)))}</strong>
              </div>
              <div>
                <span>Site fee</span>
                <strong>0 TZS</strong>
              </div>
              <div className="total">
                <span>Total to pay</span>
                <strong>{money(Math.max(0, Math.round(Number(amount) || 0)))}</strong>
              </div>
              <small>Fimi Pay may show its own charge at checkout.</small>
            </div>
            {pendingMessage && (
              <p className="notice mb-3" role="status">
                {pendingMessage}
              </p>
            )}
            <Button type="submit" className="w-full gold-button h-11" disabled={busy}>
              {busy ? "Starting payment…" : "Continue with Fimi Pay"}
            </Button>
            <p className="text-[10px] text-muted-foreground mt-3 leading-5">
              Payments are processed by Fimi Pay. Only pay from this page. Do not send money to
              anyone outside the checkout or phone prompt.
            </p>
          </form>
            </>
          )}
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
                  {d.reference.slice(0, 18)}
                  {d.reference.length > 18 ? "…" : ""} ·{" "}
                  {new Date(d.created_at).toLocaleDateString("en-GB")}
                </small>
              </span>
              <span className="text-right">
                <strong>{money(d.amount)}</strong>
                <small>{depositStatusLabel(d.status)}</small>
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
          <Link
            to={demo ? "/demo" : "/transactions"}
            search={demo ? { view: "transactions" } : {}}
            className="text-link"
          >
            View all →
          </Link>
        </div>
        <TransactionList transactions={transactions.slice(0, 8)} />
      </div>
      <Dialog
        open={!!success}
        onOpenChange={(open) => {
          if (!open) setSuccess(null);
        }}
      >
        <DialogContent className="payment-success-dialog">
          {success && (
            <>
              <span className="payment-success-icon" aria-hidden="true">
                <CheckCircle2 />
              </span>
              <DialogTitle>Payment confirmed</DialogTitle>
              <DialogDescription>
                Fimi Pay confirmed your payment and your wallet was credited.
              </DialogDescription>
              <div className="payment-success-amount">
                <small>Added to balance</small>
                <strong>+{money(success.amount)}</strong>
              </div>
              <div className="metric-row">
                <span>Available balance</span>
                <strong>{money(wallet.available)}</strong>
              </div>
              <div className="payment-success-actions">
                <Button asChild className="gold-button">
                  <Link to="/transactions" onClick={() => setSuccess(null)}>
                    View transactions
                  </Link>
                </Button>
                <Button variant="outline" onClick={() => setSuccess(null)}>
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
