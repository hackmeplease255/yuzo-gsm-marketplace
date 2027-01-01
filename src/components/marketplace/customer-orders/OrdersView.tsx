import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Clock3,
  ArrowRight,
  RotateCcw,
  MessageCircle,
  AlertCircle,
  BatteryMedium,
  ChevronRight,
  Eye,
  EyeOff,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ProductArt } from "@/components/marketplace/other-features/product-art";
import { formatDateTime } from "@/components/marketplace/payments/components/format";
import { money, statusLabel, whatsapp, type Order, type Service } from "@/lib/marketplace";
import { claimOrder } from "@/lib/marketplace.functions";
import {
  ORDER_FILTERS,
  countOrdersByFilter,
  filterOrders,
  maskSecureValue,
  parseOrderHistory,
  type OrderFilterId,
} from "./orderFilters";

export function RentalCountdown({
  expires,
  compact = false,
}: {
  expires: string;
  compact?: boolean;
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const seconds = Math.max(0, Math.floor((new Date(expires).getTime() - now) / 1000));
  const label = compact
    ? `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
    : `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m ${seconds % 60}s remaining`;
  return (
    <span className={compact ? "rental-battery" : "rental-countdown"}>
      {compact ? <BatteryMedium size={15} /> : <Clock3 size={10} />}
      {label}
    </span>
  );
}

function isActive(order: Order) {
  return Boolean(order.expires_at && new Date(order.expires_at).getTime() > Date.now());
}

function canRentAgain(order: Order) {
  return (
    !isActive(order) && ["success", "refunded", "rejected", "cancelled"].includes(order.status)
  );
}

export function Status({ status }: { status: string }) {
  return (
    <span className={`status-chip status-${status}`}>
      <span>●</span>
      {statusLabel(status)}
    </span>
  );
}

/**
 * Displays sensitive submitted values (IMEI, serial, account details) masked
 * by default with an explicit reveal/hide control.
 */
function SecureValue({ value, label }: { value: string; label: string }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="tracking-secure">
      <span className="tracking-secure-value" data-revealed={revealed ? "true" : "false"}>
        {revealed ? value : maskSecureValue(value)}
      </span>
      <button
        type="button"
        className="tracking-secure-toggle"
        aria-pressed={revealed}
        aria-label={`${revealed ? "Hide" : "Reveal"} ${label}`}
        onClick={() => setRevealed((current) => !current)}
      >
        {revealed ? <EyeOff size={12} aria-hidden="true" /> : <Eye size={12} aria-hidden="true" />}
        {revealed ? "Hide" : "Reveal"}
      </button>
    </div>
  );
}

export function OrderRow({
  order,
  services,
  onSelect,
  table = false,
}: {
  order: Order;
  services: Service[];
  onSelect: (o: Order) => void;
  table?: boolean;
}) {
  const service = services.find((s) => s.id === order.service_id);
  if (table) {
    return (
      <div
        className="order-row order-row-table"
        role="button"
        tabIndex={0}
        onClick={() => onSelect(order)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect(order);
          }
        }}
      >
        <span className="order-service">
          <ProductArt
            small
            brand={service?.brand ?? "Cerberus"}
            artworkUrl={service?.artwork_url ?? undefined}
            brandLogoUrl={service?.brand_logo_url ?? undefined}
          />
          <span>
            <h4>{order.service_name}</h4>
            <p>{order.category.toUpperCase()}</p>
          </span>
        </span>
        <span className="order-number">
          <strong>#{order.order_no}</strong>
          <small>
            {new Date(order.created_at).toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </small>
        </span>
        <span className="order-status-cell">
          {isActive(order) ? (
            <RentalCountdown expires={order.expires_at!} compact />
          ) : (
            <Status status={order.status} />
          )}
          {["rejected", "cancelled"].includes(order.status) && (
            <span className="order-refund-note">Refunded</span>
          )}
          {canRentAgain(order) && (
            <Link
              to="/services/$slug"
              params={{ slug: service?.slug ?? "" }}
              className="rent-again"
              onClick={(event) => event.stopPropagation()}
            >
              <RefreshCw size={10} />
              Rent again
            </Link>
          )}
        </span>
        <span className="order-price">
          {money(order.amount)}
          <ChevronRight size={13} />
        </span>
      </div>
    );
  }
  return (
    <div className="order-row">
      <ProductArt
        small
        brand={service?.brand ?? "Cerberus"}
        artworkUrl={service?.artwork_url ?? undefined}
        brandLogoUrl={service?.brand_logo_url ?? undefined}
      />
      <div>
        <Button
          className="h-auto p-0 text-left justify-start whitespace-normal font-semibold"
          variant="link"
          onClick={() => onSelect(order)}
        >
          <h4>{order.service_name}</h4>
        </Button>
        <p>
          {order.category.toUpperCase()} · #{order.order_no} ·{" "}
          {new Date(order.created_at).toLocaleDateString("en-GB")}
        </p>
      </div>
      <div className="order-trailing">
        <Status status={order.status} />
        <strong>{money(order.amount)}</strong>
        {isActive(order) && <RentalCountdown expires={order.expires_at!} />}
      </div>
    </div>
  );
}

function dayLabel(date: Date) {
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

export function OrderTracking({
  order,
  orders = [],
  services,
  onClose,
  demo = false,
}: {
  order: Order | null;
  orders?: Order[];
  services: Service[];
  onClose: () => void;
  demo?: boolean;
}) {
  const [reason, setReason] = useState("");
  const [claim, setClaim] = useState(false);
  const [busy, setBusy] = useState(false);
  const fn = useServerFn(claimOrder);
  const qc = useQueryClient();
  const s = services.find((s) => s.id === order?.service_id);
  const history = useMemo(
    () =>
      parseOrderHistory(order?.history).filter((entry) => entry.at || entry.status || entry.label),
    [order?.history],
  );
  const timeline = useMemo(() => {
    if (history.length > 0) return history;
    if (!order) return [];
    return [
      {
        status: "pending",
        label: "Order placed",
        at: order.created_at,
      },
    ];
  }, [history, order]);
  const claimCount = orders.filter((o) => o.status === "claim").length;
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 1);
  const recent = orders
    .filter((o) => new Date(o.created_at).getTime() >= since.getTime())
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const groups = new Map<string, Order[]>();
  for (const item of recent) {
    const key = new Date(item.created_at).toDateString();
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  async function send() {
    if (!order) return;
    setBusy(true);
    try {
      if (demo) {
        toast("Demo claim only — no real order changed");
      } else {
        await fn({ data: { id: order.id, reason } });
        await qc.invalidateQueries({ queryKey: ["account"] });
        toast.success("Claim opened");
      }
      setClaim(false);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unable to open claim");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={!!order}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
          setClaim(false);
        }
      }}
    >
      <DialogContent className="tracking-modal tracking-sheet">
        {order && (
          <>
            <div className="tracking-heading">
              <p>ORDER #{order.order_no}</p>
              <DialogTitle className="tracking-count">{order.service_name}</DialogTitle>
              <DialogDescription className="sr-only">
                Order #{order.order_no}, {order.service_name}
              </DialogDescription>
              <div className="tracking-heading-meta">
                <Status status={order.status} />
                <strong>{money(order.amount)}</strong>
                {claimCount > 0 && (
                  <span className="tracking-claim-pill">
                    <i /> {claimCount} in claim
                  </span>
                )}
              </div>
            </div>
            <div className="tracking-body">
              <div className="tracking-focus">
                <ProductArt
                  small
                  brand={s?.brand ?? "Cerberus"}
                  artworkUrl={s?.artwork_url ?? undefined}
                  brandLogoUrl={s?.brand_logo_url ?? undefined}
                />
                <div>
                  <h3>{order.service_name}</h3>
                  <p>
                    #{order.order_no} ·{" "}
                    {order.status === "claim" ? "Claim in progress" : statusLabel(order.status)}
                  </p>
                </div>
                <Status status={order.status} />
              </div>

              <div className="tracking-recent">
                <div className="tracking-recent-head">
                  <span>
                    <Clock3 size={13} /> LAST 24 HOURS
                  </span>
                  <span className="badge">{recent.length}</span>
                </div>
                {Array.from(groups).map(([day, list]) => (
                  <div key={day} className="tracking-day">
                    <div className="tracking-day-label">
                      <span>{dayLabel(new Date(day))}</span>
                    </div>
                    {list.map((item) => {
                      const itemService = services.find((entry) => entry.id === item.service_id);
                      return (
                        <div className="tracking-line" key={item.id}>
                          <ProductArt
                            small
                            brand={itemService?.brand ?? "Cerberus"}
                            artworkUrl={itemService?.artwork_url ?? undefined}
                            brandLogoUrl={itemService?.brand_logo_url ?? undefined}
                          />
                          <div>
                            <strong>{item.service_name}</strong>
                            <small>
                              #{item.order_no} ·{" "}
                              {new Date(item.created_at).toLocaleTimeString("en-GB", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </small>
                          </div>
                          {isActive(item) ? (
                            <RentalCountdown expires={item.expires_at!} compact />
                          ) : canRentAgain(item) ? (
                            <Link
                              to="/services/$slug"
                              params={{ slug: itemService?.slug ?? "" }}
                              className="rent-again"
                            >
                              <RefreshCw size={10} />
                              Rent again
                            </Link>
                          ) : (
                            <Status status={item.status} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
                {!recent.length && <p className="orders-empty">No orders in the last 24 hours.</p>}
              </div>

              <details className="tracking-more" open>
                <summary>
                  Order details & history
                  <ChevronRight size={14} />
                </summary>
                <div className="tracking-facts">
                  <div>
                    <small>Order reference</small>
                    <strong>#{order.order_no}</strong>
                  </div>
                  <div>
                    <small>Order date</small>
                    {formatDateTime(order.created_at)}
                  </div>
                  <div>
                    <small>Amount paid</small>
                    <strong>{money(order.amount)}</strong>
                  </div>
                  <div>
                    <small>Payment method</small>
                    Wallet balance (TZS)
                  </div>
                  <div>
                    <small>{s?.category === "rental" ? "Rental duration" : "Delivery"}</small>
                    {s?.duration_hours
                      ? `${s.duration_hours} hours`
                      : (s?.delivery_time ?? "Minutes")}
                  </div>
                  <div>
                    <small>Order status</small>
                    {order.status === "claim" ? "Claim in progress" : statusLabel(order.status)}
                  </div>
                  {order.expires_at && (
                    <div>
                      <small>Rental expiry</small>
                      {formatDateTime(order.expires_at)}
                      <span className="tracking-expiry-state">
                        {isActive(order) ? "Active" : "Ended"}
                      </span>
                    </div>
                  )}
                  {order.imei && (
                    <div className="tracking-fact-wide">
                      <small>IMEI / Serial (protected)</small>
                      <SecureValue
                        key={`${order.id}-imei`}
                        value={order.imei}
                        label="IMEI or serial"
                      />
                    </div>
                  )}
                  {order.note && (
                    <div className="tracking-fact-wide">
                      <small>Submitted information (protected)</small>
                      <SecureValue
                        key={`${order.id}-note`}
                        value={order.note}
                        label="submitted information"
                      />
                    </div>
                  )}
                </div>
                {isActive(order) && (
                  <div className="notice">
                    <RentalCountdown expires={order.expires_at!} />
                  </div>
                )}
                <h4 className="tracking-history-title">Order timeline</h4>
                <div className="tracking-timeline">
                  {timeline.map((item, i) => (
                    <div className="history-item" key={`${item.at}-${i}`}>
                      <span className="history-dot" aria-hidden="true" />
                      <div>
                        <p>{item.label}</p>
                        <small>{item.at ? formatDateTime(item.at) : "—"}</small>
                      </div>
                    </div>
                  ))}
                </div>
                {order.admin_reply && (
                  <div className="tracking-admin-reply">
                    <strong>Administrator response</strong>
                    <p>{order.admin_reply}</p>
                  </div>
                )}
                {claim ? (
                  <div className="field mt-4">
                    <label htmlFor="claim-reason">Describe the issue</label>
                    <textarea
                      id="claim-reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={500}
                    />
                    <Button disabled={reason.trim().length < 5 || busy} onClick={() => void send()}>
                      {busy ? "Submitting…" : "Submit claim"}
                    </Button>
                  </div>
                ) : (
                  ["success", "processing"].includes(order.status) && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-4"
                      onClick={() => setClaim(true)}
                    >
                      <AlertCircle />
                      Open a claim
                    </Button>
                  )
                )}
                {s && (
                  <Button asChild variant="outline" size="sm" className="mt-4 mr-2">
                    <Link to="/services/$slug" params={{ slug: s.slug }}>
                      <RotateCcw />
                      {s.category === "rental" ? "Rent again" : "Order again"}
                    </Link>
                  </Button>
                )}
                <Button asChild variant="outline" size="sm" className="mt-4">
                  <a
                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello, I need help with order #${order.order_no}`)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle />
                    Contact support
                  </a>
                </Button>
              </details>

              <div className="tracking-sheet-footer">
                <Button asChild>
                  <Link to={demo ? "/demo" : "/orders"} search={demo ? { view: "orders" } : {}}>
                    <span aria-hidden="true">▣</span>
                    My orders
                  </Link>
                </Button>
                <Button variant="secondary" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function OrdersView({
  orders,
  services,
  demo = false,
  title = false,
}: {
  orders: Order[];
  services: Service[];
  demo?: boolean;
  title?: boolean;
}) {
  const [filter, setFilter] = useState<OrderFilterId>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const list = useMemo(
    () => filterOrders(orders, { filter, query: search }),
    [orders, filter, search],
  );
  const counts = useMemo(() => countOrdersByFilter(orders), [orders]);
  const groups = new Map<string, Order[]>();
  for (const o of list) {
    const day = new Date(o.created_at).toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    groups.set(day, [...(groups.get(day) ?? []), o]);
  }
  return (
    <>
      <div className="orders-toolbar">
        <div className="orders-toolbar-top">
          {title ? (
            <h1>My orders</h1>
          ) : (
            <span className="orders-toolbar-label">
              <Clock3 size={14} /> Order tracking
            </span>
          )}
          <label className="search-field">
            <Search />
            <input
              aria-label="Search orders"
              placeholder="Service, IMEI or order no."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
        <div className="filter-pills" role="tablist" aria-label="Filter orders by status">
          {ORDER_FILTERS.map((f) => (
            <Button
              key={f.id}
              className={filter === f.id ? "active-filter" : ""}
              variant="ghost"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label} {counts[f.id]}
            </Button>
          ))}
        </div>
      </div>
      <div className="orders-table">
        <div className="orders-table-head">
          <span>Service</span>
          <span>Order</span>
          <span>Status</span>
          <span>Price</span>
        </div>
        {Array.from(groups).map(([day, groupList]) => (
          <div key={day}>
            <div className="orders-day">
              <span>{dayLabel(new Date(groupList[0]!.created_at))}</span>
              <span>
                {groupList.length} {groupList.length === 1 ? "order" : "orders"}
              </span>
            </div>
            {groupList.map((o) => (
              <OrderRow key={o.id} order={o} services={services} onSelect={setSelected} table />
            ))}
          </div>
        ))}
        {list.length === 0 && (
          <div className="orders-empty">
            {orders.length === 0 ? "No orders yet." : "No orders match these filters."}
            <br />
            <Link className="text-link mt-3" to="/services">
              Explore services
              <ArrowRight />
            </Link>
          </div>
        )}
      </div>
      <OrderTracking
        order={selected}
        orders={orders}
        services={services}
        onClose={() => setSelected(null)}
        demo={demo}
      />
    </>
  );
}
