import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  CheckCircle2,
  Clock3,
  Eye,
  History,
  Loader2,
  MessageSquareText,
  Search,
  ShoppingBag,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { money } from "@/lib/marketplace";
import { updateOrderStatus, type AdminOrderRow } from "@/lib/admin/admin.functions";
import type { AdminSectionProps } from "../../types";
import {
  EmptyState,
  Modal,
  Pill,
  SectionHeading,
  formatDateTime,
  orderStatusLabel,
  orderStatusTone,
} from "../../components/primitives";

const FILTERS = [
  "all",
  "pending",
  "processing",
  "success",
  "claim",
  "rejected",
  "cancelled",
  "refunded",
] as const;

type OrderFilter = (typeof FILTERS)[number];

const EDITABLE_STATUSES = ["pending", "processing", "success", "rejected", "cancelled"] as const;
type EditableStatus = (typeof EDITABLE_STATUSES)[number];

function adminCategoryLabel(category: string): string {
  return (
    {
      rental: "Tool Rental",
      licenses: "Activation & Licenses",
      imei: "IMEI / SN Service",
      files: "File Service",
    }[category] ?? category
  );
}

function isClosedStatus(status: string): boolean {
  return status === "rejected" || status === "cancelled" || status === "refunded";
}

function OrderDetailModal({
  order,
  onClose,
  refresh,
}: {
  order: AdminOrderRow;
  onClose: () => void;
  refresh: () => Promise<void>;
}) {
  const updateOrder = useServerFn(updateOrderStatus);
  const closed = isClosedStatus(order.status);
  const initialStatus: EditableStatus = (EDITABLE_STATUSES as readonly string[]).includes(
    order.status,
  )
    ? (order.status as EditableStatus)
    : "processing";
  const [status, setStatus] = useState<EditableStatus>(initialStatus);
  const [reply, setReply] = useState(order.adminReply);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const changed = status !== initialStatus || reply.trim() !== order.adminReply;
  const willRefund =
    (status === "rejected" || status === "cancelled") &&
    !isClosedStatus(order.status) &&
    !["rejected", "cancelled"].includes(order.status);

  function askToSave() {
    setError("");
    if (!changed) {
      setError("Change the status or write a reply before updating this order.");
      return;
    }
    if (status === "rejected" || status === "cancelled" || status === "success") {
      setConfirming(true);
      return;
    }
    void commit();
  }

  async function commit() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await updateOrder({ data: { id: order.id, status, reply: reply.trim() } });
      toast.success(`Order #${order.orderNo} updated to ${orderStatusLabel(status)}.`);
      await refresh();
      onClose();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unable to update this order.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const history =
    order.history.length > 0
      ? order.history
      : [{ status: order.status, at: order.createdAt, label: "Order placed" }];

  return (
    <Modal
      title={`Order #${order.orderNo}`}
      subtitle={`${order.serviceName} · placed ${formatDateTime(order.createdAt)}`}
      onClose={() => {
        if (!busy) onClose();
      }}
      size="wide"
      footer={
        closed ? (
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>
            Close
          </button>
        ) : confirming ? (
          <div className="adm-inline-confirm">
            <div>
              <strong>
                {status === "rejected" || status === "cancelled"
                  ? `Reject order and refund ${money(order.amount)}?`
                  : status === "success"
                    ? "Mark this order as completed?"
                    : "Confirm this order update?"}
              </strong>
              <span>
                {willRefund
                  ? "The order amount is returned to the customer's wallet and a refund transaction is recorded."
                  : status === "success"
                    ? "The customer will see the order as completed and any rental period starts now."
                    : "The status timeline and reply are updated for the customer immediately."}
              </span>
            </div>
            <div className="adm-inline-confirm-actions">
              <button
                type="button"
                className="adm-btn adm-btn-ghost adm-btn-sm"
                disabled={busy}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`adm-btn adm-btn-sm ${status === "rejected" || status === "cancelled" ? "adm-btn-danger" : "adm-btn-primary"}`}
                disabled={busy}
                onClick={() => void commit()}
              >
                {busy && <Loader2 className="adm-spin" aria-hidden="true" />}
                {status === "rejected" || status === "cancelled"
                  ? "Reject & refund"
                  : status === "success"
                    ? "Mark completed"
                    : "Confirm update"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              className="adm-btn adm-btn-ghost"
              onClick={onClose}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-primary"
              disabled={busy || !changed}
              onClick={askToSave}
            >
              Save order update
            </button>
          </>
        )
      }
    >
      <div className="adm-order-head">
        <div className="adm-pill-row">
          <Pill tone={orderStatusTone(order.status)} dot>
            {orderStatusLabel(order.status)}
          </Pill>
          <Pill tone="neutral">{adminCategoryLabel(order.category)}</Pill>
          {order.expiresAt && <Pill tone="blue">Expires {formatDateTime(order.expiresAt)}</Pill>}
        </div>
        <strong className="adm-order-amount">{money(order.amount)}</strong>
      </div>

      <div className="adm-detail-grid">
        <div>
          <span>Customer</span>
          <strong>{order.customerName}</strong>
        </div>
        <div>
          <span>Customer email</span>
          <strong>{order.customerEmail || "—"}</strong>
        </div>
        <div>
          <span>Service</span>
          <strong>{order.serviceName}</strong>
        </div>
        <div>
          <span>IMEI / serial number</span>
          <strong className={order.imei ? "adm-mono" : ""}>{order.imei || "Not provided"}</strong>
        </div>
        <div>
          <span>Customer note</span>
          <strong>{order.note || "—"}</strong>
        </div>
        <div>
          <span>Last updated</span>
          <strong>{formatDateTime(order.updatedAt)}</strong>
        </div>
      </div>

      {order.adminReply && (
        <div className="adm-reply-box">
          <span>
            <MessageSquareText aria-hidden="true" /> Current reply to customer
          </span>
          <p>{order.adminReply}</p>
        </div>
      )}

      <div className="adm-order-columns">
        <section className="adm-subcard">
          <h4>
            <History aria-hidden="true" /> Status history
          </h4>
          <ol className="adm-timeline">
            {history.map((entry, index) => (
              <li key={`${entry.status}-${entry.at}-${index}`}>
                <span className={`adm-timeline-dot adm-dot-${entry.status || "pending"}`} />
                <div>
                  <strong>{entry.label || orderStatusLabel(entry.status)}</strong>
                  <span>{formatDateTime(entry.at)}</span>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="adm-subcard">
          <h4>
            <Clock3 aria-hidden="true" /> Manage order
          </h4>
          {closed ? (
            <div className="adm-note adm-note-red">
              <ShieldAlert aria-hidden="true" />
              <p>
                This order is closed ({orderStatusLabel(order.status)}). Refunds and status changes
                are locked to protect the customer's wallet history.
              </p>
            </div>
          ) : (
            <form
              className="adm-form"
              onSubmit={(event) => {
                event.preventDefault();
                askToSave();
              }}
            >
              <label className="adm-field">
                <span>Order status</span>
                <select
                  value={status}
                  disabled={busy}
                  onChange={(event) => setStatus(event.target.value as EditableStatus)}
                >
                  <option value="pending">Pending — waiting for review</option>
                  <option value="processing">Processing — approved, working on it</option>
                  <option value="success">Completed — delivered to customer</option>
                  <option value="rejected">Rejected — refund order amount</option>
                  <option value="cancelled">Cancelled — refund order amount</option>
                </select>
              </label>
              <label className="adm-field">
                <span>Reply to customer</span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={reply}
                  disabled={busy}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder="Activation details, delivery notes or reason for rejection…"
                />
                <em>{reply.length}/500 characters</em>
              </label>
              {error && (
                <p className="adm-error" role="alert">
                  {error}
                </p>
              )}
              {confirming && (
                <div className="adm-inline-confirm adm-inline-confirm-stacked">
                  <p>
                    <strong>
                      {willRefund
                        ? `Confirm: reject order and refund ${money(order.amount)}?`
                        : "Confirm: mark this order as completed?"}
                    </strong>{" "}
                    {willRefund
                      ? "The refund is added to the customer wallet and cannot be undone from this screen."
                      : "The customer will see the order as completed immediately."}
                  </p>
                  <div className="adm-inline-confirm-actions">
                    <button
                      type="button"
                      className="adm-btn adm-btn-ghost adm-btn-sm"
                      disabled={busy}
                      onClick={() => setConfirming(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className={`adm-btn adm-btn-sm ${willRefund ? "adm-btn-danger" : "adm-btn-primary"}`}
                      disabled={busy}
                      onClick={() => void commit()}
                    >
                      {busy && <Loader2 className="adm-spin" aria-hidden="true" />}
                      {willRefund ? "Reject & refund" : "Mark completed"}
                    </button>
                  </div>
                </div>
              )}
              {!confirming && (
                <button
                  type="submit"
                  className="adm-btn adm-btn-primary"
                  disabled={busy || !changed}
                >
                  Save order update
                </button>
              )}
            </form>
          )}
        </section>
      </div>
    </Modal>
  );
}

export function OrdersSection({ data, refresh }: AdminSectionProps) {
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const order of data.orders) map.set(order.status, (map.get(order.status) ?? 0) + 1);
    return map;
  }, [data.orders]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.orders.filter((order) => {
      if (filter !== "all" && order.status !== filter) return false;
      if (!query) return true;
      return [
        `#${order.orderNo}`,
        order.orderNo,
        order.customerName,
        order.customerEmail,
        order.serviceName,
        order.imei,
        order.note,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [data.orders, filter, search]);

  const selected = selectedId
    ? (data.orders.find((order) => order.id === selectedId) ?? null)
    : null;

  return (
    <div className="adm-section">
      <SectionHeading
        title="Order management"
        description="Track every customer order, approve and process requests, update statuses and keep replies visible to the customer."
        actions={
          <span className="adm-counter">
            <ShoppingBag aria-hidden="true" /> {data.orders.length} order
            {data.orders.length === 1 ? "" : "s"}
          </span>
        }
      />

      <div className="adm-filter-row">
        <div className="adm-filter-pills" role="group" aria-label="Filter orders by status">
          {FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              className={`adm-pill-btn ${filter === value ? "is-active" : ""}`}
              onClick={() => setFilter(value)}
            >
              {value === "all" ? "All orders" : orderStatusLabel(value)}
              <span>{value === "all" ? data.orders.length : (counts.get(value) ?? 0)}</span>
            </button>
          ))}
        </div>
        <div className="adm-search adm-search-sm">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order #, customer, service or IMEI"
            aria-label="Search orders"
          />
        </div>
      </div>

      <div className="adm-card adm-table-card">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag aria-hidden="true" />}
            title={data.orders.length === 0 ? "No orders yet" : "No orders match these filters"}
            description={
              data.orders.length === 0
                ? "When customers place orders from the storefront they appear here for approval, processing and completion."
                : "Try another status filter or clear the search box to see all orders."
            }
          />
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Service</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="adm-align-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong className="adm-order-no">#{order.orderNo}</strong>
                      <span className="adm-cell-sub">{formatDateTime(order.createdAt)}</span>
                    </td>
                    <td>
                      <strong>{order.customerName}</strong>
                      <span className="adm-cell-sub">{order.customerEmail || "—"}</span>
                    </td>
                    <td>
                      <strong>{order.serviceName}</strong>
                      <span className="adm-cell-sub">
                        {adminCategoryLabel(order.category)}
                        {order.imei ? ` · IMEI ${order.imei}` : ""}
                      </span>
                    </td>
                    <td>
                      <strong className="adm-money">{money(order.amount)}</strong>
                    </td>
                    <td>
                      <Pill tone={orderStatusTone(order.status)} dot>
                        {orderStatusLabel(order.status)}
                      </Pill>
                    </td>
                    <td>
                      <div className="adm-row-actions adm-row-actions-end">
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline adm-btn-sm"
                          onClick={() => setSelectedId(order.id)}
                        >
                          <Eye aria-hidden="true" />
                          {isClosedStatus(order.status) ? "View details" : "View & manage"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="adm-status-notes">
        <div className="adm-status-note">
          <Clock3 aria-hidden="true" />
          <div>
            <strong>Approve &amp; process</strong>
            <span>Move pending orders to Processing so the customer knows work has started.</span>
          </div>
        </div>
        <div className="adm-status-note">
          <CheckCircle2 aria-hidden="true" />
          <div>
            <strong>Complete deliveries</strong>
            <span>
              Mark orders Completed with activation details; Tool Rental expiry starts
              automatically.
            </span>
          </div>
        </div>
        <div className="adm-status-note">
          <XCircle aria-hidden="true" />
          <div>
            <strong>Reject with refund</strong>
            <span>
              Rejecting or cancelling refunds the order amount to the customer wallet once.
            </span>
          </div>
        </div>
      </div>

      {selected && (
        <OrderDetailModal order={selected} onClose={() => setSelectedId(null)} refresh={refresh} />
      )}
    </div>
  );
}
