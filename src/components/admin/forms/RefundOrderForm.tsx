import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { RotateCcw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { money } from "@/lib/marketplace";
import { refundOrder, type AdminDashboardData } from "@/lib/admin/admin.functions";
import { ConfirmDialog, type ConfirmRequest } from "../components/primitives";
import { AdminButton } from "../components/AdminButton";

function newKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `refund-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function RefundOrderForm({
  data,
  refresh,
}: {
  data: AdminDashboardData;
  refresh: () => Promise<void>;
}) {
  const submitRefund = useServerFn(refundOrder);
  const [orderId, setOrderId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(newKey);
  const canRefund = data.capabilities.manualRefunds;

  const eligible = useMemo(
    () =>
      data.orders.filter((order) => !["rejected", "cancelled", "refunded"].includes(order.status)),
    [data.orders],
  );
  const selected = orderId ? (eligible.find((order) => order.id === orderId) ?? null) : null;
  const alreadyRefunded = useMemo(
    () =>
      data.refunds
        .filter((refund) => refund.orderId === orderId)
        .reduce((sum, refund) => sum + refund.amount, 0),
    [data.refunds, orderId],
  );
  const remaining = selected ? Math.max(0, selected.amount - alreadyRefunded) : 0;

  useEffect(() => {
    if (selected) setAmount(String(remaining));
  }, [selected, remaining]);

  function prepare() {
    setError("");
    if (!canRefund) {
      setError("Manual refunds need deploy/admin-upgrade.sql. No changes were made.");
      return;
    }
    if (!selected) {
      setError("Choose an eligible order to refund.");
      return;
    }
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 1 || value !== Math.round(value)) {
      setError("Enter a whole refund amount greater than 0 TZS.");
      return;
    }
    if (value > remaining) {
      setError(`Refund cannot exceed the remaining refundable amount of ${money(remaining)}.`);
      return;
    }
    if (reason.trim().length < 3) {
      setError("Enter a clear refund reason (at least 3 characters).");
      return;
    }
    const valueToRefund = value;
    setConfirm({
      title: `Refund ${money(valueToRefund)} for order #${selected.orderNo}?`,
      message:
        valueToRefund >= remaining
          ? "This is a full remaining refund. The customer wallet is credited atomically, a refund ledger entry and wallet transaction are created, and the order is marked refunded so it cannot be refunded again."
          : "This is a partial refund. The customer wallet is credited atomically, the order stays open for the remaining value and further refunds are capped at the unrefunded balance.",
      details: [
        `Customer: ${selected.customerName} (${selected.customerEmail || "no email"})`,
        `Order: #${selected.orderNo} · ${selected.serviceName}`,
        `Order amount: ${money(selected.amount)} · Already refunded: ${money(alreadyRefunded)}`,
        `Refund now: ${money(valueToRefund)} · Remaining after: ${money(remaining - valueToRefund)}`,
        `Reason: ${reason.trim()}`,
        "Enforced in PostgreSQL with row locking and an idempotency key.",
      ],
      confirmLabel: "Issue refund to wallet",
      tone: "warning",
      onConfirm: async () => {
        await submitRefund({
          data: {
            orderId: selected.id,
            amount: valueToRefund,
            reason: reason.trim(),
            idempotencyKey,
          },
        });
        toast.success(`${money(valueToRefund)} refunded to ${selected.customerName}'s wallet.`);
        setOrderId("");
        setAmount("");
        setReason("");
        setIdempotencyKey(newKey());
        await refresh();
      },
    });
  }

  return (
    <section className="adm-card">
      <div className="adm-card-head">
        <div>
          <h3>Issue a manual order refund</h3>
          <p>
            For legitimate support cases. Rejecting or cancelling an order still refunds it
            automatically; this form is only for open or completed orders.
          </p>
        </div>
        <span className="adm-card-icon adm-tone-amber">
          <RotateCcw aria-hidden="true" />
        </span>
      </div>

      {!canRefund && (
        <div className="adm-note adm-note-amber">
          <ShieldAlert aria-hidden="true" />
          <p>
            Manual refunds are locked until <code>deploy/admin-upgrade.sql</code> is applied. No
            wallet or order can be changed from this screen.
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
            <span>Eligible order</span>
            <select
              value={orderId}
              disabled={!canRefund || eligible.length === 0}
              onChange={(event) => setOrderId(event.target.value)}
            >
              <option value="">
                {eligible.length === 0 ? "No eligible orders" : "Choose an order…"}
              </option>
              {eligible.map((order) => {
                const refunded = data.refunds
                  .filter((refund) => refund.orderId === order.id)
                  .reduce((sum, refund) => sum + refund.amount, 0);
                return (
                  <option key={order.id} value={order.id}>
                    #{order.orderNo} · {order.customerName} · {order.serviceName} ·{" "}
                    {money(order.amount)}
                    {refunded > 0 ? ` (${money(refunded)} already refunded)` : ""}
                  </option>
                );
              })}
            </select>
            <em>
              Closed orders (rejected, cancelled, refunded) are excluded because they are already
              refunded or locked by the automatic refund rules.
            </em>
          </label>
          <label className="adm-field">
            <span>Refund amount (TZS)</span>
            <input
              type="number"
              min={1}
              max={Math.max(1, remaining)}
              step={1}
              value={amount}
              disabled={!canRefund || !selected}
              placeholder="0"
              onChange={(event) => setAmount(event.target.value)}
            />
            {selected && (
              <em>
                Paid {money(selected.amount)} · refunded {money(alreadyRefunded)} · remaining{" "}
                {money(remaining)}
              </em>
            )}
          </label>
          <div className="adm-field">
            <span>Refundable balance</span>
            <div className="adm-readonly-value">
              {selected ? money(remaining) : "Select an order"}
            </div>
            <em>Partial refunds are supported. The database blocks over-refunds.</em>
          </div>
          <label className="adm-field adm-field-wide">
            <span>Refund reason</span>
            <textarea
              rows={3}
              maxLength={300}
              value={reason}
              disabled={!canRefund}
              placeholder="Explain why this refund is approved. This is stored in the ledger and audit log."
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
            variant="primary"
            icon={<RotateCcw aria-hidden="true" />}
            disabled={!canRefund || !selected}
          >
            Review &amp; issue refund
          </AdminButton>
        </div>
      </form>
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </section>
  );
}
