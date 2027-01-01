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
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { CustomerHeaderAccount, CustomerMenuItem } from "../types";

const MENU_ITEMS: CustomerMenuItem[] = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/profile", label: "My profile" },
  { to: "/orders", label: "My orders" },
  { to: "/invoices", label: "My invoices" },
  { to: "/transactions", label: "My transactions" },
  { to: "/reseller-api", label: "Reseller API" },
  { to: "/referral", label: "Referral" },
];

const ICONS: Record<CustomerMenuItem["to"], LucideIcon> = {
  "/dashboard": LayoutDashboard,
  "/profile": UserRound,
  "/orders": ShoppingBag,
  "/invoices": ReceiptText,
  "/transactions": ArrowLeftRight,
  "/reseller-api": Code2,
  "/referral": Gift,
};

export type AccountDropdownProps = {
  account: CustomerHeaderAccount;
  onClose: () => void;
  onSignOut: () => void;
};

/** White customer account menu with navy Add balance card. */
export function AccountDropdown({ account, onClose, onSignOut }: AccountDropdownProps) {
  const reduced = useReducedMotion();
  const navigate = useNavigate();

  function renderItem(item: CustomerMenuItem) {
    const Icon = ICONS[item.to];
    return (
      <Link key={item.to} to={item.to} role="menuitem" onClick={onClose}>
        <Icon className="tfx-account-icon" aria-hidden="true" />
        <span>{item.label}</span>
      </Link>
    );
  }

  return (
    <motion.div
      className="tfx-account-dropdown"
      role="menu"
      aria-label="Account menu"
      initial={reduced ? false : { opacity: 0, y: -8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
    >
      {MENU_ITEMS.slice(0, 2).map(renderItem)}
      <Link to="/wallet" role="menuitem" className="tfx-account-topup" onClick={onClose}>
        <Wallet className="tfx-account-topup-icon" aria-hidden="true" />
        <span className="tfx-account-topup-label">Add balance</span>
        <span className="tfx-account-topup-currency">TZS</span>
      </Link>
      {MENU_ITEMS.slice(2).map(renderItem)}
      <div className="tfx-account-divider" aria-hidden="true" />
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
        <LogOut className="tfx-account-icon" aria-hidden="true" />
        <span>Sign out</span>
      </button>
    </motion.div>
  );
}
