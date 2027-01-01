import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownLeft, ArrowUpRight, ShieldAlert, Wallet } from "lucide-react";
import { toast } from "sonner";
import { money } from "@/lib/marketplace";
import { adjustWallet, type AdminDashboardData } from "@/lib/admin/admin.functions";
import { ConfirmDialog, type ConfirmRequest } from "../components/primitives";
import { AdminButton } from "../components/AdminButton";

function newKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `wallet-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function WalletAdjustmentForm({
  data,
  refresh,
}: {
  data: AdminDashboardData;
  refresh: () => Promise<void>;
}) {
  const submitAdjustment = useServerFn(adjustWallet);
  const [userId, setUserId] = useState("");
  const [direction, setDirection] = useState<"credit" | "debit">("credit");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(newKey);
  const canAdjust = data.capabilities.walletAdjustments;

  const selected = useMemo(
    () => (userId ? (data.users.find((user) => user.userId === userId) ?? null) : null),
    [data.users, userId],
  );
  const value = Number(amount);
  const validValue = Number.isFinite(value) && value >= 1 && value === Math.round(value);
  const projected = selected
    ? direction === "credit"
      ? selected.walletAvailable + (validValue ? value : 0)
      : selected.walletAvailable - (validValue ? value : 0)
    : 0;

  function prepare() {
    setError("");
    if (!canAdjust) {
      setError("Wallet adjustments need deploy/admin-upgrade.sql. No changes were made.");
      return;
    }
    if (!selected) {
      setError("Choose a customer wallet.");
      return;
    }
    if (!validValue || value > 1_000_000_000) {
      setError("Enter a whole amount greater than 0 TZS.");
      return;
    }
    if (direction === "debit" && value > selected.walletAvailable) {
      setError(`Debit exceeds the available balance of ${money(selected.walletAvailable)}.`);
      return;
    }
    if (reason.trim().length < 3) {
      setError("Enter a reason for this correction (at least 3 characters).");
      return;
    }
    const amountValue = value;
    setConfirm({
      title: `${direction === "credit" ? "Credit" : "Debit"} ${money(amountValue)} ${direction === "credit" ? "to" : "from"} ${selected.displayName || selected.username || selected.email}?`,
      message:
        direction === "credit"
          ? "The wallet is credited atomically, a ledger transaction and wallet adjustment record are created, and the action is written to the audit log. This is real customer money — confirm the reason carefully."
          : "The wallet is debited atomically only when sufficient available balance exists. A ledger transaction and adjustment record are created, and the action is audited. This is real customer money.",
      details: [
        `Customer: ${selected.displayName || selected.username || "Customer"} (${selected.email || "no email"})`,
        `Available balance: ${money(selected.walletAvailable)} → ${money(projected)}`,
        `Amount: ${money(amountValue)}`,
        `Reason: ${reason.trim()}${reference.trim() ? ` · Reference: ${reference.trim()}` : ""}`,
        "Negative balances are blocked. Idempotency prevents a double posting.",
      ],
      confirmLabel: direction === "credit" ? "Confirm wallet credit" : "Confirm wallet debit",
      tone: direction === "debit" ? "danger" : "warning",
      onConfirm: async () => {
        await submitAdjustment({
          data: {
            userId: selected.userId,
            direction,
            amount: amountValue,
            reason: reason.trim(),
            reference: reference.trim(),
            idempotencyKey,
          },
        });
        toast.success(
          `${money(amountValue)} ${direction === "credit" ? "credited to" : "debited from"} ${selected.displayName || selected.username || selected.email}.`,
        );
        setAmount("");
        setReason("");
        setReference("");
        setUserId("");
        setIdempotencyKey(newKey());
        await refresh();
      },
    });
  }

  return (
    <section className="adm-card">
      <div className="adm-card-head">
        <div>
          <h3>Manual wallet credit or debit</h3>
          <p>
            For approved financial corrections only. Every change creates a ledger entry, locks the
            wallet row, prevents negative balances and writes an audit record.
          </p>
        </div>
        <span className="adm-card-icon adm-tone-amber">
          <Wallet aria-hidden="true" />
        </span>
      </div>

      {!canAdjust && (
        <div className="adm-note adm-note-amber">
          <ShieldAlert aria-hidden="true" />
          <p>
            Wallet adjustments are locked until <code>deploy/admin-upgrade.sql</code> is applied. No
            wallet can be changed from this screen.
          </p>
        </div>
      )}

      <form
        className="adm-form"
        onSubmit={(event) => {
          event.preventDefault();
          prepare();
        }}
      >
        <div className="adm-form-grid">
          <label className="adm-field adm-field-wide">
            <span>Customer wallet</span>
            <select
              value={userId}
              disabled={!canAdjust}
              onChange={(event) => setUserId(event.target.value)}
            >
              <option value="">Choose a customer…</option>
              {data.users.map((user) => (
                <option key={user.userId} value={user.userId}>
                  {user.displayName || user.username || "Customer"} · {user.email || "no email"} ·{" "}
                  {money(user.walletAvailable)} available
                </option>
              ))}
            </select>
          </label>
          <label className="adm-field">
            <span>Adjustment type</span>
            <select
              value={direction}
              disabled={!canAdjust}
              onChange={(event) => setDirection(event.target.value as "credit" | "debit")}
            >
              <option value="credit">Credit — add funds to wallet</option>
              <option value="debit">Debit — remove funds (balance permitting)</option>
            </select>
          </label>
          <label className="adm-field">
            <span>Amount (TZS)</span>
            <input
              type="number"
              min={1}
              max={1_000_000_000}
              step={1}
              value={amount}
              disabled={!canAdjust}
              placeholder="0"
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
          <div className="adm-field">
            <span>Balance preview</span>
            <div className="adm-readonly-value">
              {selected
                ? `${money(selected.walletAvailable)} → ${money(Math.max(0, projected))}`
                : "Select a customer"}
            </div>
            <em>
              {selected && direction === "debit" && validValue && value > selected.walletAvailable
                ? "Insufficient available balance for this debit."
                : "Pending orders keep locked funds separate."}
            </em>
          </div>
          <label className="adm-field">
            <span>Reference (optional)</span>
            <input
              maxLength={120}
              value={reference}
              disabled={!canAdjust}
              placeholder="Ticket number, receipt or approval reference"
              onChange={(event) => setReference(event.target.value)}
            />
          </label>
          <label className="adm-field adm-field-wide">
            <span>Reason for adjustment</span>
            <textarea
              rows={3}
              maxLength={300}
              value={reason}
              disabled={!canAdjust}
              placeholder="Explain the approved correction. This appears in the wallet ledger and audit log."
              onChange={(event) => setReason(event.target.value)}
            />
            <em>{reason.length}/300 characters</em>
          </label>
        </div>
        {error && (
          <p className="adm-error" role="alert">
            {error}
          </p>
        )}
        <div className="adm-form-actions">
          <AdminButton
            type="submit"
            variant={direction === "debit" ? "danger-outline" : "primary"}
            icon={
              direction === "credit" ? (
                <ArrowDownLeft aria-hidden="true" />
              ) : (
                <ArrowUpRight aria-hidden="true" />
              )
            }
            disabled={!canAdjust || !selected}
          >
            Review &amp; {direction === "credit" ? "credit" : "debit"} wallet
          </AdminButton>
        </div>
      </form>
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </section>
  );
}
