import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Headphones,
  Power,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  UserPlus,
  UserX,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { money } from "@/lib/marketplace";
import type { AdminSectionProps } from "../../types";
import {
  EmptyState,
  Pill,
  SectionHeading,
  formatDateTime,
  formatDate,
  orderStatusLabel,
  orderStatusTone,
  timeAgo,
} from "../../components/primitives";

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function lastDays(count: number) {
  const days: Array<{ key: string; label: string }> = [];
  const now = new Date();
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    days.push({
      key: dayKey(day),
      label: new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric" }).format(day),
    });
  }
  return days;
}

function ActivityTooltip({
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
      <span>{point?.orders ?? 0} order(s) placed</span>
      <span>{money(point?.revenue ?? 0)} completed revenue</span>
    </div>
  );
}

function CountTooltip({
  active,
  payload,
  label,
  unit,
}: {
  active?: boolean;
  payload?: Array<{ payload?: { count: number; value?: number } }>;
  label?: string | number;
  unit: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  return (
    <div className="adm-chart-tooltip">
      <strong>{label}</strong>
      <span>
        {point?.count ?? 0} {unit}
      </span>
      {typeof point?.value === "number" && <span>{money(point.value)}</span>}
    </div>
  );
}

const STATUS_ORDER = [
  "pending",
  "processing",
  "success",
  "claim",
  "rejected",
  "cancelled",
  "refunded",
];

export function OverviewSection({ data, onNavigate }: AdminSectionProps) {
  const series = useMemo(() => {
    const days = lastDays(14).map((day) => ({ ...day, orders: 0, revenue: 0 }));
    const index = new Map(days.map((day) => [day.key, day]));
    for (const order of data.orders) {
      const created = new Date(order.createdAt);
      if (Number.isNaN(created.getTime())) continue;
      const entry = index.get(dayKey(created));
      if (!entry) continue;
      entry.orders += 1;
      if (order.status === "success") entry.revenue += order.amount;
    }
    return days;
  }, [data.orders]);

  const depositSeries = useMemo(() => {
    const days = lastDays(14).map((day) => ({ ...day, count: 0, value: 0 }));
    const index = new Map(days.map((day) => [day.key, day]));
    for (const deposit of data.deposits) {
      const created = new Date(deposit.createdAt);
      if (Number.isNaN(created.getTime())) continue;
      const entry = index.get(dayKey(created));
      if (!entry) continue;
      entry.count += 1;
      if (deposit.status === "approved") entry.value += deposit.amount;
    }
    return days;
  }, [data.deposits]);

  const registrationSeries = useMemo(() => {
    const days = lastDays(14).map((day) => ({ ...day, count: 0 }));
    const index = new Map(days.map((day) => [day.key, day]));
    for (const user of data.users) {
      const joined = new Date(user.joinedAt);
      if (Number.isNaN(joined.getTime())) continue;
      const entry = index.get(dayKey(joined));
      if (entry) entry.count += 1;
    }
    return days;
  }, [data.users]);

  const stats = useMemo(() => {
    const orders = data.orders;
    const now = Date.now();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    const pending = orders.filter((order) => order.status === "pending");
    const processing = orders.filter((order) => order.status === "processing");
    const completed = orders.filter((order) => order.status === "success");
    const rejected = orders.filter((order) => order.status === "rejected");
    const cancelled = orders.filter((order) => order.status === "cancelled");
    const refunded = orders.filter((order) => order.status === "refunded");
    const completedRevenue = completed.reduce((sum, order) => sum + order.amount, 0);
    const totalOrderValue = orders
      .filter((order) => !["rejected", "cancelled", "refunded"].includes(order.status))
      .reduce((sum, order) => sum + order.amount, 0);
    const walletAvailable = data.users.reduce((sum, user) => sum + user.walletAvailable, 0);
    const walletLocked = data.users.reduce((sum, user) => sum + user.walletLocked, 0);
    const approvedDeposits = data.deposits.filter((deposit) => deposit.status === "approved");
    const pendingDeposits = data.deposits.filter((deposit) => deposit.status === "pending");
    const openTickets = data.tickets.filter((ticket) => ticket.status !== "resolved");
    const activeServices = data.services.filter(
      (service) => service.available && !service.archived_at,
    );
    const disabledServices = data.services.filter(
      (service) => !service.available && !service.archived_at,
    );
    const archivedServices = data.services.filter((service) => service.archived_at);
    const totalRefunds = data.transactions
      .filter((tx) => tx.kind === "refund" && tx.amount > 0)
      .reduce((sum, tx) => sum + tx.amount, 0);
    const manualRefundTotal = data.refunds.reduce((sum, refund) => sum + refund.amount, 0);
    const newCustomers = data.users.filter((user) => {
      const joined = Date.parse(user.joinedAt);
      return Number.isFinite(joined) && now - joined <= thirtyDays;
    }).length;
    const activeAccounts = data.users.filter((user) => !user.banned).length;
    const suspendedAccounts = data.users.filter((user) => user.banned).length;
    const admins = data.users.filter((user) => user.isAdmin).length;
    const verified = data.users.filter((user) => user.emailConfirmed).length;
    return {
      pending,
      processing,
      completed,
      rejected,
      cancelled,
      refunded,
      completedRevenue,
      totalOrderValue,
      walletAvailable,
      walletLocked,
      approvedDeposits,
      pendingDeposits,
      openTickets,
      activeServices,
      disabledServices,
      archivedServices,
      totalRefunds,
      manualRefundTotal,
      newCustomers,
      activeAccounts,
      suspendedAccounts,
      admins,
      verified,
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
      label: "Registered customers",
      value: String(data.users.length),
      hint: `${stats.newCustomers} new in 30 days · ${stats.activeAccounts} active · ${stats.suspendedAccounts} suspended`,
      icon: Users,
      tone: "blue",
    },
    {
      label: "Total orders",
      value: String(data.orders.length),
      hint: `${stats.pending.length} pending · ${stats.processing.length} processing · ${stats.completed.length} completed`,
      icon: ShoppingBag,
      tone: "indigo",
    },
    {
      label: "Completed revenue",
      value: money(stats.completedRevenue),
      hint: `Only completed orders · ${money(stats.totalOrderValue)} non-closed order value`,
      icon: TrendingUp,
      tone: "green",
    },
    {
      label: "Customer wallet liabilities",
      value: money(stats.walletAvailable),
      hint: `${money(stats.walletLocked)} locked in open orders · not business profit`,
      icon: Wallet,
      tone: "blue",
    },
    {
      label: "Approved deposits",
      value: money(stats.approvedDeposits.reduce((sum, item) => sum + item.amount, 0)),
      hint: `${stats.approvedDeposits.length} approved · ${stats.pendingDeposits.length} pending (${money(
        stats.pendingDeposits.reduce((sum, item) => sum + item.amount, 0),
      )})`,
      icon: CircleDollarSign,
      tone: "gold",
    },
    {
      label: "Refunds",
      value: money(stats.totalRefunds),
      hint: `${money(stats.manualRefundTotal)} manual · automatic reject/cancel refunds included`,
      icon: RotateCcw,
      tone: "amber",
    },
    {
      label: "Support tickets",
      value: String(stats.openTickets.length),
      hint: `${data.tickets.length} total · ${stats.openTickets.length} open or in progress`,
      icon: Headphones,
      tone: "purple",
    },
    {
      label: "Catalogue availability",
      value: `${stats.activeServices.length} live`,
      hint: `${stats.disabledServices.length} disabled · ${stats.archivedServices.length} archived · ${data.services.length} total`,
      icon: Wrench,
      tone: "green",
    },
  ];

  const statusMix = STATUS_ORDER.map((status) => ({
    status,
    count: data.orders.filter((order) => order.status === status).length,
  })).filter((item) => item.count > 0);

  const bestSelling = useMemo(() => {
    const map = new Map<string, { name: string; orders: number; value: number }>();
    for (const order of data.orders) {
      if (["rejected", "cancelled", "refunded"].includes(order.status)) continue;
      const entry = map.get(order.serviceName) ?? { name: order.serviceName, orders: 0, value: 0 };
      entry.orders += 1;
      entry.value += order.amount;
      map.set(order.serviceName, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => b.orders - a.orders || b.value - a.value)
      .slice(0, 6);
  }, [data.orders]);

  const activity = useMemo(() => {
    type Item = { id: string; title: string; detail: string; at: string; tone: string };
    const items: Item[] = [];
    for (const entry of data.audit.slice(0, 10)) {
      items.push({
        id: `audit-${entry.id}`,
        title: entry.summary || entry.action,
        detail: `${entry.actorEmail || "Administrator"} · admin action`,
        at: entry.createdAt,
        tone: "blue",
      });
    }
    for (const order of data.orders.slice(0, 8)) {
      items.push({
        id: `order-${order.id}`,
        title: `Order #${order.orderNo} — ${order.serviceName}`,
        detail: `${order.customerName} · ${money(order.amount)} · ${orderStatusLabel(order.status)}`,
        at: order.createdAt,
        tone: "indigo",
      });
    }
    items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    return items.slice(0, 8);
  }, [data.audit, data.orders]);

  const recentOrders = data.orders.slice(0, 5);
  const pendingDeposits = stats.pendingDeposits.slice(0, 5);
  const recentTransactions = data.transactions.slice(0, 5);
  const recentTickets = data.tickets.slice(0, 5);
  const hasOrders = data.orders.length > 0;

  return (
    <div className="adm-section adm-overview">
      <SectionHeading
        title="Business overview"
        description="Real-time analytics from live database records: customers, orders, completed revenue, wallet liabilities, deposits, refunds, catalogue and support."
        actions={
          <div className="adm-heading-meta">
            <span className="adm-live-dot" aria-hidden="true" />
            Updated {formatDateTime(data.fetchedAt)}
          </div>
        }
      />

      <div className="adm-note adm-note-blue">
        <ShieldCheck aria-hidden="true" />
        <p>
          <strong>How the numbers differ:</strong> completed revenue counts only orders with status
          Completed. Total order value includes all non-closed orders. Customer wallet balances are
          liabilities the business owes customers — they are not profit. Deposits are approved
          top-ups; refunds are money returned to customer wallets.
        </p>
      </div>

      <div className="adm-stats-grid adm-stats-grid-4">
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

      <div className="adm-grid-2 adm-grid-charts">
        <section className="adm-card adm-chart-card">
          <div className="adm-card-head">
            <div>
              <h3>Orders &amp; completed revenue</h3>
              <p>Orders placed and revenue from completed orders over the last 14 days.</p>
            </div>
            <span className="adm-card-icon">
              <BarChart3 aria-hidden="true" />
            </span>
          </div>
          {!hasOrders ? (
            <div className="adm-chart-empty">
              <BarChart3 aria-hidden="true" />
              <strong>No order activity yet</strong>
              <p>Orders placed by customers are charted here automatically.</p>
            </div>
          ) : (
            <div className="adm-chart">
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart data={series} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#e6ecf7" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#7c8ba1" }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    yAxisId="orders"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "#7c8ba1" }}
                    width={38}
                  />
                  <YAxis yAxisId="revenue" orientation="right" hide />
                  <Tooltip content={<ActivityTooltip />} />
                  <Bar
                    yAxisId="orders"
                    dataKey="orders"
                    name="Orders"
                    fill="#c7d9ff"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={18}
                  />
                  <Line
                    yAxisId="revenue"
                    type="monotone"
                    dataKey="revenue"
                    name="Completed revenue"
                    stroke="#0f766e"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#0f766e", strokeWidth: 0 }}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="adm-chart-foot">
            <span>
              <i className="adm-legend-dot adm-legend-blue" aria-hidden="true" /> Orders placed
            </span>
            <span>
              <i className="adm-legend-dot adm-legend-teal" aria-hidden="true" /> Completed revenue
            </span>
          </div>
        </section>

        <section className="adm-card adm-chart-card">
          <div className="adm-card-head">
            <div>
              <h3>Deposit activity</h3>
              <p>Deposit requests submitted and approved value over the last 14 days.</p>
            </div>
            <span className="adm-card-icon adm-tone-gold">
              <Wallet aria-hidden="true" />
            </span>
          </div>
          {data.deposits.length === 0 ? (
            <div className="adm-chart-empty">
              <Wallet aria-hidden="true" />
              <strong>No deposit requests yet</strong>
              <p>Customer wallet top-up requests will appear here.</p>
            </div>
          ) : (
            <div className="adm-chart">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={depositSeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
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
                    width={38}
                  />
                  <Tooltip content={<CountTooltip unit="deposit request(s)" />} />
                  <Bar
                    dataKey="count"
                    name="Deposits"
                    fill="#f59e0b"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="adm-chart-foot">
            <span>
              <i className="adm-legend-dot adm-legend-amber" aria-hidden="true" /> Deposit requests
            </span>
            <span>Hover for approved value</span>
          </div>
        </section>
      </div>

      <div className="adm-grid-2">
        <section className="adm-card adm-chart-card">
          <div className="adm-card-head">
            <div>
              <h3>Customer registration trends</h3>
              <p>New customer accounts created over the last 14 days.</p>
            </div>
            <span className="adm-card-icon">
              <UserPlus aria-hidden="true" />
            </span>
          </div>
          {data.users.length === 0 ? (
            <div className="adm-chart-empty">
              <UserPlus aria-hidden="true" />
              <strong>No customers registered yet</strong>
              <p>New customer sign-ups are charted here automatically.</p>
            </div>
          ) : (
            <div className="adm-chart">
              <ResponsiveContainer width="100%" height={230}>
                <AreaChart
                  data={registrationSeries}
                  margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="admAreaBlue2" x1="0" y1="0" x2="0" y2="1">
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
                    width={38}
                  />
                  <Tooltip content={<CountTooltip unit="new customer(s)" />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fill="url(#admAreaBlue2)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="adm-chart-foot">
            <span>
              <i className="adm-legend-dot adm-legend-blue" aria-hidden="true" /> Registrations per
              day
            </span>
            <span>
              {data.users.length} total accounts · {stats.verified} verified email
            </span>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Best-selling services</h3>
              <p>Ranked by real order count, excluding rejected, cancelled and refunded orders.</p>
            </div>
            <span className="adm-card-icon adm-tone-gold">
              <TrendingUp aria-hidden="true" />
            </span>
          </div>
          {bestSelling.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag aria-hidden="true" />}
              title="No sales data yet"
              description="Best-selling services appear when customers place orders."
            />
          ) : (
            <ul className="adm-mix">
              {bestSelling.map((item, index) => {
                const max = bestSelling[0]?.orders ?? 1;
                const percent = Math.round((item.orders / max) * 100);
                return (
                  <li key={item.name}>
                    <div className="adm-mix-head">
                      <span>
                        <strong>
                          {index + 1}. {item.name}
                        </strong>
                      </span>
                      <span>
                        {item.orders} order{item.orders === 1 ? "" : "s"} · {money(item.value)}
                      </span>
                    </div>
                    <div className="adm-mix-bar" aria-hidden="true">
                      <i
                        className="adm-mix-fill adm-mix-success"
                        style={{ width: `${Math.max(6, percent)}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Order status distribution</h3>
              <p>Every order grouped by its current status.</p>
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
          <div className="adm-status-notes adm-status-notes-compact">
            <div className="adm-status-note">
              <CheckCircle2 aria-hidden="true" />
              <div>
                <strong>{money(stats.completedRevenue)} completed revenue</strong>
                <span>{stats.completed.length} completed orders</span>
              </div>
            </div>
            <div className="adm-status-note">
              <Clock3 aria-hidden="true" />
              <div>
                <strong>{money(stats.totalOrderValue)} non-closed order value</strong>
                <span>{stats.pending.length + stats.processing.length} open order(s)</span>
              </div>
            </div>
            <div className="adm-status-note">
              <UserX aria-hidden="true" />
              <div>
                <strong>
                  {stats.rejected.length + stats.cancelled.length + stats.refunded.length} closed or
                  refunded
                </strong>
                <span>Automatic refunds applied once</span>
              </div>
            </div>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>System snapshot</h3>
              <p>Live catalogue, payments, support and maintenance state.</p>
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
                  {stats.activeServices.length} of {data.services.length} services live
                </strong>
                <span>
                  {stats.disabledServices.length} disabled · {stats.archivedServices.length}{" "}
                  archived
                </span>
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
          <div className="adm-pill-row adm-mt">
            <Pill tone="neutral">
              <BadgeCheck aria-hidden="true" /> {stats.admins} administrator(s)
            </Pill>
            <Pill tone="neutral">
              <ShieldCheck aria-hidden="true" /> {stats.verified} verified email(s)
            </Pill>
            <Pill tone={data.capabilities.upgrade ? "green" : "amber"}>
              Admin upgrade {data.capabilities.upgrade ? "active" : "not applied"}
            </Pill>
          </div>
        </section>
      </div>

      <div className="adm-grid-2 adm-queue-grid">
        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Recent customer orders</h3>
              <p>Newest orders placed on the storefront.</p>
            </div>
            <button type="button" className="adm-link-btn" onClick={() => onNavigate("orders")}>
              All orders <ArrowRight aria-hidden="true" />
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag aria-hidden="true" />}
              title="No orders yet"
              description="New customer orders will appear here."
            />
          ) : (
            <ul className="adm-compact-list">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <div>
                    <strong>
                      #{order.orderNo} · {order.serviceName}
                    </strong>
                    <span>
                      {order.customerName} · {formatDate(order.createdAt)} · {money(order.amount)}
                    </span>
                  </div>
                  <Pill tone={orderStatusTone(order.status)}>{orderStatusLabel(order.status)}</Pill>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Pending deposits</h3>
              <p>Top-up requests waiting for payment verification.</p>
            </div>
            <button type="button" className="adm-link-btn" onClick={() => onNavigate("payments")}>
              Review all <ArrowRight aria-hidden="true" />
            </button>
          </div>
          {pendingDeposits.length === 0 ? (
            <EmptyState
              icon={<Wallet aria-hidden="true" />}
              title="No pending deposits"
              description="All deposit requests have been reviewed."
            />
          ) : (
            <ul className="adm-compact-list">
              {pendingDeposits.map((deposit) => (
                <li key={deposit.id}>
                  <div>
                    <strong>
                      {deposit.customerName} · {money(deposit.amount)}
                    </strong>
                    <span>
                      {deposit.method} · Ref {deposit.reference || "—"} ·{" "}
                      {formatDate(deposit.createdAt)}
                    </span>
                  </div>
                  <Pill tone="amber" dot>
                    Pending
                  </Pill>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Recent wallet transactions</h3>
              <p>Latest deposits, order payments, refunds and corrections.</p>
            </div>
            <button type="button" className="adm-link-btn" onClick={() => onNavigate("refunds")}>
              Refunds <ArrowRight aria-hidden="true" />
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <EmptyState
              icon={<Wallet aria-hidden="true" />}
              title="No transactions yet"
              description="Wallet activity appears here as customers use the storefront."
            />
          ) : (
            <ul className="adm-compact-list">
              {recentTransactions.map((tx) => (
                <li key={tx.id}>
                  <div>
                    <strong>{tx.description || tx.kind}</strong>
                    <span>
                      {tx.customerName} · {formatDate(tx.createdAt)} · {tx.kind}
                    </span>
                  </div>
                  <strong className={tx.amount >= 0 ? "adm-money-positive" : ""}>
                    {tx.amount >= 0 ? "+" : "−"}
                    {money(Math.abs(tx.amount))}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Recent support tickets</h3>
              <p>Customer conversations needing a response.</p>
            </div>
            <button type="button" className="adm-link-btn" onClick={() => onNavigate("support")}>
              All tickets <ArrowRight aria-hidden="true" />
            </button>
          </div>
          {recentTickets.length === 0 ? (
            <EmptyState
              icon={<Headphones aria-hidden="true" />}
              title="No support tickets yet"
              description="Customer support requests will appear here."
            />
          ) : (
            <ul className="adm-compact-list">
              {recentTickets.map((ticket) => (
                <li key={ticket.id}>
                  <div>
                    <strong>{ticket.subject}</strong>
                    <span>
                      {ticket.customerName} · {formatDate(ticket.createdAt)}
                    </span>
                  </div>
                  <Pill
                    tone={
                      ticket.status === "resolved"
                        ? "green"
                        : ticket.status === "in_progress"
                          ? "blue"
                          : "amber"
                    }
                  >
                    {ticket.status.replace("_", " ")}
                  </Pill>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Recent activity</h3>
              <p>Orders and administrator changes recorded in the audit log.</p>
            </div>
            <button type="button" className="adm-link-btn" onClick={() => onNavigate("audit")}>
              Audit log <ArrowRight aria-hidden="true" />
            </button>
          </div>
          {activity.length === 0 ? (
            <EmptyState
              icon={<UserPlus aria-hidden="true" />}
              title="No activity recorded yet"
              description="New orders and administrator actions will appear here."
            />
          ) : (
            <ul className="adm-activity">
              {activity.map((item) => (
                <li key={item.id}>
                  <span className={`adm-activity-icon adm-tone-${item.tone}`}>
                    <ReceiptText aria-hidden="true" />
                  </span>
                  <div className="adm-activity-body">
                    <strong>{item.title}</strong>
                    <span>{item.detail}</span>
                  </div>
                  <time dateTime={item.at} title={formatDateTime(item.at)}>
                    {timeAgo(item.at)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h3>Recent administrator activity</h3>
              <p>Latest privileged actions from the immutable audit log.</p>
            </div>
            <button type="button" className="adm-link-btn" onClick={() => onNavigate("audit")}>
              View log <ArrowRight aria-hidden="true" />
            </button>
          </div>
          {data.audit.length === 0 ? (
            <EmptyState
              icon={<ShieldCheck aria-hidden="true" />}
              title="No administrator actions yet"
              description="Service, customer, financial and system changes are recorded here."
            />
          ) : (
            <ul className="adm-compact-list">
              {data.audit.slice(0, 7).map((entry) => (
                <li key={entry.id}>
                  <div>
                    <strong>{entry.summary || entry.action}</strong>
                    <span>
                      {entry.actorEmail || "Administrator"} · {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                  <Pill tone="neutral">{entry.action}</Pill>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
