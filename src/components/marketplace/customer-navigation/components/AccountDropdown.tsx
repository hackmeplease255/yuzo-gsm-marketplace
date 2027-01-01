import { Link, useNavigate } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import {
  Gift,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  UserRound,
  Wallet,
} from "lucide-react";
import { money } from "@/lib/marketplace";
import type { CustomerHeaderAccount, CustomerMenuItem } from "../types";

const PRIMARY_ITEMS: CustomerMenuItem[] = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/profile", label: "My profile" },
];

const ACCOUNT_ITEMS: CustomerMenuItem[] = [
  { to: "/invoices", label: "My invoices" },
  { to: "/orders", label: "My orders" },
  { to: "/referral", label: "Referral" },
];

const ICONS = {
  "/dashboard": LayoutDashboard,
  "/profile": UserRound,
  "/invoices": ReceiptText,
  "/orders": ShoppingBag,
  "/referral": Gift,
} as const;

export type AccountDropdownProps = {
  account: CustomerHeaderAccount;
  onClose: () => void;
  onSignOut: () => void;
};

/** White customer account menu, matching the UnlockRapide reference. */
export function AccountDropdown({ account, onClose, onSignOut }: AccountDropdownProps) {
  const reduced = useReducedMotion();
  const navigate = useNavigate();

  function renderItem(item: CustomerMenuItem) {
    const Icon = ICONS[item.to];
    return (
      <Link key={item.to} to={item.to} role="menuitem" onClick={onClose}>
        <span className="tfx-account-item-icon" aria-hidden="true">
          <Icon />
        </span>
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
      <div className="tfx-account-links">{PRIMARY_ITEMS.map(renderItem)}</div>
      <div className="tfx-account-divider" aria-hidden="true" />
      <div className="tfx-account-links tfx-account-links--rail">
        {ACCOUNT_ITEMS.map(renderItem)}
      </div>
      <div className="tfx-account-divider" aria-hidden="true" />
      <Link to="/wallet" role="menuitem" className="tfx-account-topup" onClick={onClose}>
        <span className="tfx-account-topup-icon" aria-hidden="true">
          <Wallet />
        </span>
        <span className="tfx-account-topup-copy">
          <strong>Add balance</strong>
          <small>{account.balance < 10000 ? "Low balance" : "Top up your wallet"}</small>
        </span>
        <span className="tfx-account-topup-currency">TZS</span>
      </Link>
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
        <span className="tfx-account-item-icon" aria-hidden="true">
          <LogOut />
        </span>
        <span>Logout</span>
      </button>
      {account.isAdmin && (
        <>
          <div className="tfx-account-divider" aria-hidden="true" />
          <Link to="/admin" role="menuitem" onClick={onClose}>
            <span className="tfx-account-item-icon" aria-hidden="true">
              <ShieldCheck />
            </span>
            <span>Administration</span>
          </Link>
        </>
      )}
    </motion.div>
  );
}
