import { Link, useNavigate } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftRight,
  Code2,
  Gift,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  ShoppingBag,
  User,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { CustomerHeaderAccount, CustomerMenuItem } from "../types";

const PRIMARY_ITEMS: CustomerMenuItem[] = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/profile", label: "My profile" },
];

const ACCOUNT_ITEMS: CustomerMenuItem[] = [
  { to: "/invoices", label: "My invoices" },
  { to: "/orders", label: "My orders" },
  { to: "/transactions", label: "My transactions" },
  { to: "/reseller-api", label: "Reseller API" },
  { to: "/referral", label: "Referral" },
];

const ICONS: Record<CustomerMenuItem["to"], LucideIcon> = {
  "/dashboard": LayoutDashboard,
  "/profile": User,
  "/invoices": ReceiptText,
  "/orders": ShoppingBag,
  "/transactions": ArrowLeftRight,
  "/reseller-api": Code2,
  "/referral": Gift,
};

function Connector({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={`tfx-account-connector ${className}`}>
      <span className="tfx-account-connector-dot" />
      <span className="tfx-account-connector-line" />
      <span className="tfx-account-connector-ring" />
    </span>
  );
}

export type AccountDropdownProps = {
  account: CustomerHeaderAccount;
  onClose: () => void;
  onSignOut: () => void;
};

/** Customer account menu, matching the reference TopBar implementation. */
export function AccountDropdown({ account, onClose, onSignOut }: AccountDropdownProps) {
  const reduced = useReducedMotion();
  const navigate = useNavigate();

  function renderItem(item: CustomerMenuItem) {
    const Icon = ICONS[item.to];
    return (
      <Link key={item.to} to={item.to} role="menuitem" className="tfx-menu-row" onClick={onClose}>
        <span className="tfx-menu-row-icon" aria-hidden="true">
          <Icon strokeWidth={1.6} />
        </span>
        {item.label}
      </Link>
    );
  }

  return (
    <>
      <Connector className="tfx-account-connector--left" />
      <Connector className="tfx-account-connector--right" />
      <motion.div
        className="tfx-account-dropdown"
        role="menu"
        aria-label="Account menu"
        initial={reduced ? false : { opacity: 0, y: -8, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      >
        {PRIMARY_ITEMS.map(renderItem)}
        <div className="tfx-account-divider tfx-account-divider--thick" aria-hidden="true" />
        <div className="tfx-account-group">
          <span className="tfx-account-group-rail" aria-hidden="true" />
          {ACCOUNT_ITEMS.map(renderItem)}
        </div>
        <div className="tfx-account-divider" aria-hidden="true" />
        <Link to="/wallet" role="menuitem" className="tfx-account-topup" onClick={onClose}>
          <span className="tfx-account-topup-icon" aria-hidden="true">
            <Wallet strokeWidth={2} />
          </span>
          <span className="tfx-account-topup-copy">
            <span className="tfx-account-topup-title">Add balance</span>
            <span className="tfx-account-topup-sub">
              {account.balance < 10000 ? "Low balance" : "Top up your wallet"}
            </span>
          </span>
          <span className="tfx-account-topup-currency">TZS</span>
        </Link>
        <div className="tfx-account-divider tfx-account-divider--thin" aria-hidden="true" />
        <button
          type="button"
          role="menuitem"
          className="tfx-account-logout"
          onClick={() => {
            onClose();
            onSignOut();
            void navigate({ to: "/" });
          }}
        >
          <LogOut strokeWidth={2} aria-hidden="true" />
          Logout
        </button>
      </motion.div>
    </>
  );
}
