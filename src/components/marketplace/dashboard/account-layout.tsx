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
  ShieldCheck,
  Code2,
} from "lucide-react";

/**
 * Customer portal navigation, in the same order as the UnlockRapide sidebar:
 * account pages first, then Reseller API and Referral. Support stays reachable
 * from the header, footer, dashboard and floating assistant.
 */
export const accountLinks = [
  { to: "/dashboard", name: "Dashboard", Icon: LayoutDashboard },
  { to: "/profile", name: "My profile", Icon: UserRound },
  { to: "/wallet", name: "Add balance", Icon: Wallet },
  { to: "/orders", name: "My orders", Icon: ShoppingBag },
  { to: "/invoices", name: "My invoices", Icon: ReceiptText },
  { to: "/transactions", name: "My transactions", Icon: ArrowLeftRight },
  { to: "/reseller-api", name: "Reseller API", Icon: Code2 },
  { to: "/referral", name: "Referral", Icon: Gift },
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
      </aside>
      <main className="min-w-0 fade-in">{children}</main>
    </div>
  );
}
