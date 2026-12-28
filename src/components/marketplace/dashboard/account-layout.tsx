import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  LayoutDashboard,
  UserRound,
  Wallet,
  ShoppingBag,
  ReceiptText,
  Gift,
  ArrowLeftRight,
  Headphones,
  ShieldCheck,
  Sparkles,
  Code2,
} from "lucide-react";
export const accountLinks = [
  { to: "/dashboard", name: "Dashboard", Icon: LayoutDashboard },
  { to: "/profile", name: "My profile", Icon: UserRound },
  { to: "/wallet", name: "Add balance", Icon: Wallet },
  { to: "/orders", name: "My orders", Icon: ShoppingBag },
  { to: "/invoices", name: "My invoices", Icon: ReceiptText },
  { to: "/transactions", name: "My transactions", Icon: ArrowLeftRight },
  { to: "/referral", name: "Referral", Icon: Gift },
  { to: "/reseller-api", name: "Reseller API", Icon: Code2 },
  { to: "/support", name: "Support", Icon: Headphones },
  { to: "/assistant", name: "Assistant", Icon: Sparkles },
] as const;

const quickLinks = [
  { to: "/dashboard", name: "Dashboard", Icon: LayoutDashboard },
  { to: "/profile", name: "My profile", Icon: UserRound },
  { to: "/wallet", name: "Add balance", Icon: Wallet },
  { to: "/orders", name: "My orders", Icon: ShoppingBag },
  { to: "/transactions", name: "Transactions", Icon: ArrowLeftRight },
] as const;

export function AccountLayout({
  children,
  admin = false,
}: {
  children: ReactNode;
  admin?: boolean;
}) {
  return (
    <div className="container account-layout">
      <nav className="account-quick-tabs" aria-label="My account">
        {quickLinks.map(({ to, name, Icon }) => (
          <Link key={to} to={to}>
            <Icon />
            {name}
          </Link>
        ))}
      </nav>
      <aside className="account-sidebar">
        <div className="sidebar-label">MY SPACE</div>
        {accountLinks.map(({ to, name, Icon }) => (
          <Link key={to} to={to}>
            <Icon />
            {name}
          </Link>
        ))}
        {admin && (
          <Link to="/admin">
            <ShieldCheck />
            Administration
          </Link>
        )}
        <div className="notice mt-7">
          <ShieldCheck size={20} className="mb-2" />
          Secure wallet.
          <br />
          Tracked orders.
          <br />
          Professional support.
        </div>
      </aside>
      <main className="min-w-0 fade-in">{children}</main>
    </div>
  );
}
