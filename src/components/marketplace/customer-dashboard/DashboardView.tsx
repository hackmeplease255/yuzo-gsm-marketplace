import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ResponsiveContainer, AreaChart, Area, Tooltip } from "recharts";
import {
  Wallet,
  LockKeyhole,
  ShoppingBag,
  CheckCircle2,
  ReceiptText,
  ArrowRight,
  Gift,
  Code2,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { money, type Order, type Service, type Transaction } from "@/lib/marketplace";
import { OrderRow, OrderTracking } from "@/components/marketplace/customer-orders";
import { AnimatedNumber } from "@/components/marketplace/dashboard/animated-number";

export function DashboardView({
  name,
  wallet,
  orders,
  transactions,
  services,
  demo = false,
}: {
  name: string;
  wallet: { available: number; locked: number; total_deposits: number; total_spent: number };
  orders: Order[];
  transactions: Transaction[];
  services: Service[];
  demo?: boolean;
}) {
  const [selected, setSelected] = useState<Order | null>(null);
  const successful = orders.filter((o) => o.status === "success").length;
  const rejected = orders.filter((o) => ["rejected", "refunded"].includes(o.status)).length;
  const decided = orders.filter((o) => ["success", "rejected"].includes(o.status)).length;
  const rate = decided ? Math.round((successful / decided) * 100) : 0;
  const now = new Date();
  const thisMonth = orders.filter(
    (o) => new Date(o.created_at).getMonth() === now.getMonth(),
  ).length;
  const points = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13 + i);
    return {
      name: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      orders: orders.filter((o) => new Date(o.created_at).toDateString() === date.toDateString())
        .length,
    };
  });
  const segments = decided > 0 ? Math.min(decided, 24) : 1;
  const greenSegments = decided > 0 ? Math.round((rate / 100) * segments) : 0;
  return (
    <>
      <section className="dashboard-hero">
        <div className="dashboard-hero-grid">
          <div className="dashboard-hero-main">
            <div className="dashboard-hero-top">
              <div>
                <h1>Dashboard</h1>
                <p>Welcome back, {name}.</p>
              </div>
              <span className="dashboard-hero-badge">
                <ShoppingBag />
                {orders.length} total orders
              </span>
            </div>
            <div className="dashboard-balance">
              <div>
                <span className="dh-label">AVAILABLE BALANCE</span>
                <strong className="dh-value">
                  <AnimatedNumber value={wallet.available} format={(value) => money(value)} />
                </strong>
                {wallet.available < 10000 && (
                  <p className="dashboard-low-balance">Low balance: top up to keep ordering.</p>
                )}
              </div>
              <Button asChild className="gold-button" size="sm">
                <Link to={demo ? "/demo" : "/wallet"} search={demo ? { view: "wallet" } : {}}>
                  <Wallet />
                  Add balance
                </Link>
              </Button>
            </div>
            <div className="dh-meta">
              <div>
                <small>
                  <LockKeyhole /> LOCKED BALANCE
                </small>
                <strong>{money(wallet.locked)}</strong>
              </div>
              <div>
                <small>
                  <ReceiptText /> TOTAL RECEIPTS
                </small>
                <strong>{money(wallet.total_deposits)}</strong>
              </div>
              <div>
                <small>
                  <CheckCircle2 /> SUCCESS RATE
                </small>
                <strong>{rate}%</strong>
              </div>
            </div>
          </div>
          <div className="dashboard-activity">
            <div className="chart-head">
              <div>
                <p>ACTIVITY OVER THE LAST 14 DAYS</p>
                <h3>{thisMonth} orders this month</h3>
              </div>
              <span className="badge">{points.at(-1)?.name}</span>
            </div>
            <div className="chart-area">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={points} margin={{ top: 10, right: 6, bottom: 0, left: 6 }}>
                  <defs>
                    <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--electric)" stopOpacity={0.55} />
                      <stop offset="100%" stopColor="var(--electric)" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    content={({ active, payload }) =>
                      active && payload?.[0] ? (
                        <span className="badge">
                          {String(payload[0].payload.name)} · {String(payload[0].value)} orders
                        </span>
                      ) : null
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="orders"
                    stroke="var(--electric)"
                    strokeWidth={3}
                    fill="url(#activityFill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="chart-foot">
              <span>{points[0]?.name}</span>
              <span>Today · {points.at(-1)?.orders} orders</span>
            </div>
          </div>
        </div>
      </section>

      <div className="dashboard-grid">
        <div className="panel">
          <div className="panel-title">
            <h3>Recent orders</h3>
            <Link
              to={demo ? "/demo" : "/orders"}
              search={demo ? { view: "orders" } : {}}
              className="text-link"
            >
              View all
              <ArrowRight />
            </Link>
          </div>
          <div className="status-tabs">
            <span>In progress {orders.filter((o) => o.status === "processing").length}</span>
            <span>Waiting {orders.filter((o) => o.status === "pending").length}</span>
            <span>Success {successful}</span>
            <span>Rejected {orders.filter((o) => o.status === "rejected").length}</span>
          </div>
          {orders.slice(0, 6).map((o) => (
            <OrderRow key={o.id} order={o} services={services} onSelect={setSelected} />
          ))}
          {!orders.length && (
            <div className="orders-empty">
              Your orders will appear here.
              <br />
              <Link to="/services" className="text-link mt-3">
                Place your first order
                <ArrowRight />
              </Link>
            </div>
          )}
        </div>
        <div className="dashboard-side">
          <div className="panel">
            <div className="panel-title">
              <h3>Success rate</h3>
              <CheckCircle2 size={17} className="text-success" />
            </div>
            <div className="success-rate">
              {rate}
              <span className="text-base text-muted-foreground"> %</span>
            </div>
            <div className="success-segments" aria-hidden="true">
              {Array.from({ length: segments }, (_, index) => (
                <i
                  key={index}
                  className={
                    decided === 0
                      ? "seg-neutral"
                      : index < greenSegments
                        ? "seg-success"
                        : "seg-lost"
                  }
                />
              ))}
            </div>
            <div className="success-legend">
              <span>
                <i className="dot-success" /> {successful} successful
              </span>
              <span>
                <i className="dot-lost" /> {rejected} rejected, refunded
              </span>
            </div>
            <div className="metric-row">
              <span>Total orders</span>
              <strong>{orders.length}</strong>
            </div>
            <div className="metric-row">
              <span>Spent</span>
              <strong>{money(wallet.total_spent)}</strong>
            </div>
            <div className="metric-row">
              <span>Avg. order</span>
              <strong>
                {money(orders.length ? Math.round(wallet.total_spent / orders.length) : 0)}
              </strong>
            </div>
          </div>
          <div className="panel">
            <div className="panel-title">
              <h3>Movements</h3>
              <Link
                to={demo ? "/demo" : "/transactions"}
                search={demo ? { view: "transactions" } : {}}
                className="text-link"
              >
                View all
                <ArrowRight />
              </Link>
            </div>
            {transactions.slice(0, 4).map((t) => (
              <div className="transaction-row" key={t.id}>
                <span className="transaction-name">
                  <span className={t.amount > 0 ? "tx-icon credit" : "tx-icon"}>
                    {t.amount > 0 ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                  </span>
                  <span>
                    {t.description}
                    <small>{new Date(t.created_at).toLocaleDateString("en-GB")}</small>
                  </span>
                </span>
                <strong className={t.amount > 0 ? "credit" : ""}>
                  {t.amount > 0 ? "+" : ""}
                  {money(t.amount)}
                </strong>
              </div>
            ))}
            {!transactions.length && (
              <p className="text-xs text-muted-foreground">No wallet movements yet.</p>
            )}
          </div>
        </div>
      </div>
      <div className="dashboard-promos">
        <div className="promo-item">
          <Gift />
          <div>
            <h4>Invite your friends to TECHFIX UNLOCKER HUB</h4>
            <p>
              Share your personal referral link. Sign-ups through your link are tracked on your
              referral page, and reward eligibility is confirmed by our team.
            </p>
            <Link className="text-link" to="/referral">
              Invite my friends
              <ArrowRight />
            </Link>
          </div>
        </div>
        <div className="promo-item">
          <Code2 />
          <div>
            <h4>Reseller API</h4>
            <p>
              Interested in reselling TECHFIX UNLOCKER HUB services? Talk to our team about
              activating a reseller account.
            </p>
            <Link className="text-link" to="/support">
              Contact support
              <ArrowRight />
            </Link>
          </div>
        </div>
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
