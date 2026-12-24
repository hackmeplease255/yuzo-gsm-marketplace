import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Headphones,
  Power,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { money } from "@/lib/marketplace";
import type { AdminSectionProps } from "./section-types";
import {
  EmptyState,
  Pill,
  SectionHeading,
  formatDateTime,
  orderStatusLabel,
  orderStatusTone,
  timeAgo,
} from "./admin-ui";

function buildSeries(orders: AdminSectionProps["data"]["orders"]) {
  const days: Array<{ key: string; label: string; orders: number; revenue: number }> = [];
  const now = new Date();
  for (let offset = 13; offset >= 0; offset -= 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(
      day.getDate(),
    ).padStart(2, "0")}`;
    days.push({
      key,
      label: new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric" }).format(day),
      orders: 0,
      revenue: 0,
    });
  }
  const index = new Map(days.map((day) => [day.key, day]));
  for (const order of orders) {
    const created = new Date(order.createdAt);
    if (Number.isNaN(created.getTime())) continue;
    const key = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, "0")}-${String(
      created.getDate(),
    ).padStart(2, "0")}`;
    const entry = index.get(key);
    if (!entry) continue;
    entry.orders += 1;
    if (!["rejected", "cancelled", "refunded"].includes(order.status)) {
      entry.revenue += order.amount;
    }
  }
  return days;
}

function SeriesTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { orders: number; revenue: number } }>;
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  return (
    <div className="adm-chart-tooltip">
      <strong>{label}</strong>
      <span>{point?.orders ?? 0} order(s)</span>
      <span>{money(point?.revenue ?? 0)} order value</span>
    </div>
  );
}

const ACTIVE_ORDER_STATUSES = [
  "pending",
  "processing",
  "success",
  "claim",
  "rejected",
  "cancelled",
  "refunded",
];

export function OverviewSection({ data, onNavigate }: AdminSectionProps) {
  const series = useMemo(() => buildSeries(data.orders), [data.orders]);

  const stats = useMemo(() => {
    const orders = data.orders;
    const pending = orders.filter((order) => order.status === "pending");
    const processing = orders.filter((order) => order.status === "processing");
    const completed = orders.filter((order) => order.status === "success");
    const revenue = orders
      .filter((order) => order.status === "success" || order.status === "processing")
      .reduce((sum, order) => sum + order.amount, 0);
    const closedCount = orders.filter((order) =>
      ["rejected", "cancelled", "refunded"].includes(order.status),
    ).length;
    const completionRate =
      orders.length === 0 ? 0 : Math.round((completed.length / orders.length) * 100);
    const walletBalance = data.users.reduce((sum, user) => sum + user.walletAvailable, 0);
    const admins = data.users.filter((user) => user.isAdmin).length;
    const verified = data.users.filter((user) => user.emailConfirmed).length;
    const pendingDeposits = data.deposits.filter((deposit) => deposit.status === "pending");
    const openTickets = data.tickets.filter((ticket) => ticket.status !== "resolved");
    const availableServices = data.services.filter((service) => service.available);
    return {
      pending,
      processing,
      completed,
      revenue,
      closedCount,
      completionRate,
      walletBalance,
      admins,
      verified,
      pendingDeposits,
      openTickets,
      availableServices,
      pendingAmount: pending.reduce((sum, order) => sum + order.amount, 0),
    };
  }, [data]);

  const cards: Array<{
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
    tone: string;
  }> = [
    {
      label: "Total Users",
      value: String(data.users.length),
      hint: `${stats.admins} administrator(s) · ${stats.verified} verified email(s)`,
      icon: Users,
      tone: "blue",
    },
    {
      label: "Total Orders",
      value: String(data.orders.length),
      hint: `${stats.processing.length} processing · ${stats.pending.length} pending`,
      icon: ShoppingBag,
      tone: "indigo",
    },
    {
      label: "Pending Orders",
      value: String(stats.pending.length),
      hint: `${money(stats.pendingAmount)} awaiting action`,
      icon: Clock3,
      tone: "amber",
    },
    {
      label: "Completed Orders",
      value: String(stats.completed.length),
      hint: `${stats.completionRate}% completion rate`,
      icon: CheckCircle2,
      tone: "green",
    },
    {
      label: "Total Revenue",
      value: money(stats.revenue),
      hint: `${money(stats.walletBalance)} held in customer wallets`,
      icon: TrendingUp,
      tone: "gold",
    },
    {
      label: "Wallet Transactions",
      value: String(data.transactions.length),
      hint: `${stats.pendingDeposits.length} deposit request(s) pending review`,
      icon: ArrowLeftRight,
      tone: "purple",
    },
  ];

  const statusMix = ACTIVE_ORDER_STATUSES.map((status) => ({
    status,
    count: data.orders.filter((order) => order.status === status).length,
  })).filter((item) => item.count > 0);

  const activity = useMemo(() => {
    type Item = {
      id: string;
      icon: LucideIcon;
      tone: string;
      title: string;
      detail: string;
      at: string;
    };
    const items: Item[] = [];
    for (const entry of data.audit.slice(0, 12)) {
      items.push({
        id: `audit-${entry.id}`,
        icon: ShieldCheck,
        tone: "blue",
        title: entry.summary || entry.action,
        detail: `${entry.actorEmail || "Administrator"} · admin action`,
        at: entry.createdAt,
      });
    }
    for (const order of data.orders.slice(0, 12)) {
      items.push({
        id: `order-${order.id}`,
        icon: ReceiptText,
        tone: "indigo",
        title: `Order #${order.orderNo} — ${order.serviceName}`,
        detail: `${order.customerName} · ${money(order.amount)} · ${orderStatusLabel(order.status)}`,
        at: order.createdAt,
      });
    }
    for (const deposit of data.deposits.slice(0, 10)) {
      items.push({
        id: `deposit-${deposit.id}`,
        icon: Wallet,
        tone:
          deposit.status === "approved" ? "green" : deposit.status === "rejected" ? "red" : "amber",
        title: `Deposit ${deposit.status} — ${money(deposit.amount)}`,
        detail: `${deposit.customerName} · ${deposit.method}`,
        at: deposit.createdAt,
      });
    }
    for (const ticket of data.tickets.slice(0, 10)) {
      items.push({
        id: `ticket-${ticket.id}`,
        icon: Headphones,
        tone: "amber",
        title: `Support: ${ticket.subject}`,
        detail: `${ticket.customerName} · ${ticket.status.replace("_", " ")}`,
        at: ticket.createdAt,
      });
    }
    items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    return items.slice(0, 9);
  }, [data]);

  return (
    <div className="adm-section">
      <SectionHeading
        title="Storefront overview"
        description="A real-time summary of accounts, orders, revenue, wallet activity and recent administrator actions."
        actions={
          <div className="adm-heading-meta">
            <span className="adm-live-dot" aria-hidden="true" />
            Updated {formatDateTime(data.fetchedAt)}
          </div>
        }
      />

      <div className="adm-stats-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className={`adm-stat-card adm-tone-${card.tone}`}>
              <div className="adm-stat-top">
                <span className="adm-stat-icon" aria-hidden="true">
                  <Icon />
                </span>
                <span className="adm-stat-label">{card.label}</span>
              </div>
              <strong className="adm-stat-value">{card.value}</strong>
              <p className="adm-stat-hint">{card.hint}</p>
            </article>
          );
        })}
      </div>

      <div className="adm-grid-2">
        <section className="adm-card adm-chart-card">
          <div className="adm-card-head">
            <div>
              <h3>Order activity</h3>
              <p>Orders placed and order value across the last 14 days.</p>
            </div>
            <span className="adm-card-icon">
              <BarChart3 aria-hidden="true" />
            </span>
          </div>
          {data.orders.length === 0 ? (
            <div className="adm-chart-empty">
              <BarChart3 aria-hidden="true" />
              <strong>No order activity yet</strong>
              <p>Orders placed by customers will be charted here automatically.</p>
            </div>
          ) : (
            <div className="adm-chart">
              <ResponsiveContainer width="100%" height={264}>
                <AreaChart data={series} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="admAreaBlue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.38} />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#e6ecf7" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#7c8ba1" }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#7c8ba1" }}
                    width={40}
                  />
                  <Tooltip content={<SeriesTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="orders"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fill="url(#admAreaBlue)"
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="adm-chart-foot">
            <span>
              <i className="adm-legend-dot adm-legend-blue" aria-hidden="true" /> Orders placed
            </span>
            <span>
              <i className="adm-legend-dot adm-legend-gold" aria-hidden="true" /> Hover for order
              value
            </span>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>System snapshot</h3>
              <p>Live catalogue, payments and support queues.</p>
            </div>
            <span className="adm-card-icon">
              <CircleDollarSign aria-hidden="true" />
            </span>
          </div>
          <ul className="adm-snapshot">
            <li>
              <span className="adm-snapshot-icon adm-tone-blue">
                <Wrench aria-hidden="true" />
              </span>
              <div>
                <strong>
                  {stats.availableServices.length} of {data.services.length} services live
                </strong>
                <span>Catalogue availability</span>
              </div>
              <button type="button" className="adm-link-btn" onClick={() => onNavigate("services")}>
                Manage <ArrowRight aria-hidden="true" />
              </button>
            </li>
            <li>
              <span className="adm-snapshot-icon adm-tone-amber">
                <Wallet aria-hidden="true" />
              </span>
              <div>
                <strong>{stats.pendingDeposits.length} deposit(s) awaiting review</strong>
                <span>
                  {money(stats.pendingDeposits.reduce((sum, item) => sum + item.amount, 0))} pending
                </span>
              </div>
              <button type="button" className="adm-link-btn" onClick={() => onNavigate("payments")}>
                Review <ArrowRight aria-hidden="true" />
              </button>
            </li>
            <li>
              <span className="adm-snapshot-icon adm-tone-purple">
                <Headphones aria-hidden="true" />
              </span>
              <div>
                <strong>{stats.openTickets.length} open support ticket(s)</strong>
                <span>{data.tickets.length} total conversations</span>
              </div>
              <button type="button" className="adm-link-btn" onClick={() => onNavigate("support")}>
                Open <ArrowRight aria-hidden="true" />
              </button>
            </li>
            <li>
              <span
                className={`adm-snapshot-icon ${data.maintenance.enabled ? "adm-tone-red" : "adm-tone-green"}`}
              >
                <Power aria-hidden="true" />
              </span>
              <div>
                <strong>Maintenance mode {data.maintenance.enabled ? "is ON" : "is OFF"}</strong>
                <span>
                  {data.maintenance.enabled
                    ? "Customer access is blocked"
                    : "Storefront is accepting orders"}
                </span>
              </div>
              <button
                type="button"
                className="adm-link-btn"
                onClick={() => onNavigate("maintenance")}
              >
                Settings <ArrowRight aria-hidden="true" />
              </button>
            </li>
          </ul>
        </section>
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Recent activity</h3>
              <p>Orders, deposits, support requests and administrator changes.</p>
            </div>
            <button type="button" className="adm-link-btn" onClick={() => onNavigate("audit")}>
              Audit log <ArrowRight aria-hidden="true" />
            </button>
          </div>
          {activity.length === 0 ? (
            <EmptyState
              icon={<UserPlus aria-hidden="true" />}
              title="No activity recorded yet"
              description="New orders, deposit reviews, support tickets and admin actions will appear here."
            />
          ) : (
            <ul className="adm-activity">
              {activity.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <span className={`adm-activity-icon adm-tone-${item.tone}`}>
                      <Icon aria-hidden="true" />
                    </span>
                    <div className="adm-activity-body">
                      <strong>{item.title}</strong>
                      <span>{item.detail}</span>
                    </div>
                    <time dateTime={item.at} title={formatDateTime(item.at)}>
                      {timeAgo(item.at)}
                    </time>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Order status mix</h3>
              <p>Distribution of all orders by their current status.</p>
            </div>
            <span className="adm-card-icon">
              <ReceiptText aria-hidden="true" />
            </span>
          </div>
          {statusMix.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag aria-hidden="true" />}
              title="No orders to summarise"
              description="Status distribution appears once customers begin placing orders."
            />
          ) : (
            <ul className="adm-mix">
              {statusMix.map((item) => {
                const percent = Math.round((item.count / data.orders.length) * 100);
                return (
                  <li key={item.status}>
                    <div className="adm-mix-head">
                      <Pill tone={orderStatusTone(item.status)} dot>
                        {orderStatusLabel(item.status)}
                      </Pill>
                      <span>
                        {item.count} order{item.count === 1 ? "" : "s"} · {percent}%
                      </span>
                    </div>
                    <div className="adm-mix-bar" aria-hidden="true">
                      <i
                        className={`adm-mix-fill adm-mix-${item.status}`}
                        style={{ width: `${Math.max(4, percent)}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
