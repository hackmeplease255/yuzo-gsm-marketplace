import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  Gift,
  Layers,
  Moon,
  Smartphone,
  Sun,
} from "lucide-react";
import { Logo } from "@/components/marketplace/other-features/logo";
import { LanguageSelect } from "@/components/marketplace/other-features/language-select";
import { money } from "@/lib/marketplace";
import { useTheme } from "@/components/marketplace/theme";
import { useCustomerAccount } from "../hooks/useCustomerAccount";
import { AccountDropdown } from "./AccountDropdown";
import "../styles/customer-navigation.css";

const SERVICE_LINKS = [
  { to: "/imei", label: "IMEI / SN Service", Icon: Smartphone },
  { to: "/licenses", label: "Licenses & Credits", Icon: CreditCard },
  { to: "/rental", label: "Tool Rental", Icon: Layers },
] as const;

/**
 * Authenticated customer header. Mirrors the reference: blue bar, rounded
 * service pills, language, referral, theme switch and one joined profile +
 * wallet control that opens the account dropdown.
 */
export function CustomerHeader() {
  const { account, signOut } = useCustomerAccount();
  const { dark, toggleTheme } = useTheme();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header className="tfx-customer-header">
      <div className="container tfx-customer-header-inner">
        <Link to="/" className="tfx-customer-brand" aria-label="TECHFIX UNLOCKER HUB home">
          <Logo />
        </Link>

        <nav className="tfx-customer-nav" aria-label="Services">
          {SERVICE_LINKS.map(({ to, label, Icon }) => {
            const active = pathname === to || pathname.startsWith(`${to}/`);
            return (
              <Link
                key={to}
                to={to}
                className={`tfx-customer-nav-pill${active ? " is-active" : ""}`}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="tfx-customer-actions">
          <LanguageSelect className="tfx-customer-lang" showFlag />
          <Link to="/referral" className="tfx-customer-iconbtn" aria-label="Referral">
            <Gift aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="tfx-customer-iconbtn"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            title={dark ? "Light theme" : "Dark theme"}
          >
            {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </button>

          <div className="tfx-customer-account" ref={menuRef}>
            <button
              type="button"
              className={`tfx-customer-account-trigger${open ? " is-open" : ""}`}
              aria-expanded={open}
              aria-haspopup="menu"
              onClick={() => setOpen((value) => !value)}
            >
              <span className="tfx-customer-avatar" aria-hidden="true">
                {account.avatarUrl ? (
                  <img src={account.avatarUrl} alt="" />
                ) : (
                  <span>{account.initial}</span>
                )}
              </span>
              <span className="tfx-customer-name">{account.displayName}</span>
              <span className="tfx-customer-notch" aria-hidden="true">
                <span className="tfx-customer-notch-top" />
                <span className="tfx-customer-notch-bottom" />
                <span className="tfx-customer-notch-line" />
              </span>
              <span className="tfx-customer-wallet">
                <i className="tfx-customer-wallet-dot" aria-hidden="true" />
                <span>{money(account.balance)}</span>
                {open ? (
                  <ChevronUp strokeWidth={2} aria-hidden="true" />
                ) : (
                  <ChevronDown strokeWidth={2} aria-hidden="true" />
                )}
              </span>
            </button>
            <AnimatePresence>
              {open && (
                <AccountDropdown
                  account={account}
                  onClose={() => setOpen(false)}
                  onSignOut={() => void signOut()}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
