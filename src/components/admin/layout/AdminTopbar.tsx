import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Headphones,
  KeyRound,
  Loader2,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  ScrollText,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import type { AdminDashboardData } from "@/lib/admin/admin.functions";
import type { MaintenanceState } from "@/lib/maintenance";
import { initials } from "../components/primitives";
import type { AdminSectionId } from "./navigation";

type SearchHit = {
  key: string;
  section: AdminSectionId;
  title: string;
  subtitle: string;
  group: string;
};

export function AdminTopbar({
  sectionMeta,
  data,
  maintenance,
  adminName,
  adminEmail,
  adminUserId,
  refreshing,
  onOpenMobile,
  onSection,
  onRefresh,
  onSignOut,
  onPassword,
}: {
  sectionMeta: { label: string; description: string; group: string };
  data: AdminDashboardData;
  maintenance: MaintenanceState;
  adminName: string;
  adminEmail: string;
  adminUserId: string;
  refreshing: boolean;
  onOpenMobile: () => void;
  onSection: (section: AdminSectionId) => void;
  onRefresh: () => void;
  onSignOut: () => Promise<void>;
  onPassword: () => void;
}) {
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifyRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifyRef.current && !notifyRef.current.contains(target)) setNotificationsOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.querySelector("input")?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const notifications = useMemo(() => {
    const items: Array<{ id: string; section: AdminSectionId; title: string; detail: string }> = [];
    for (const order of data.orders.filter((item) => item.status === "pending").slice(0, 5)) {
      items.push({
        id: `order-${order.id}`,
        section: "orders",
        title: `Order #${order.orderNo} needs review`,
        detail: `${order.customerName} · ${order.serviceName}`,
      });
    }
    for (const deposit of data.deposits.filter((item) => item.status === "pending").slice(0, 5)) {
      items.push({
        id: `deposit-${deposit.id}`,
        section: "payments",
        title: `Deposit awaiting verification`,
        detail: `${deposit.customerName} · ${deposit.method}`,
      });
    }
    for (const ticket of data.tickets.filter((item) => item.status !== "resolved").slice(0, 5)) {
      items.push({
        id: `ticket-${ticket.id}`,
        section: "support",
        title: `Open ticket: ${ticket.subject}`,
        detail: `${ticket.customerName} · ${ticket.status.replace("_", " ")}`,
      });
    }
    return items;
  }, [data]);

  const hits = useMemo<SearchHit[]>(() => {
    const query = search.trim().toLowerCase();
    if (query.length < 2) return [];
    const out: SearchHit[] = [];
    for (const user of data.users) {
      const haystack = [user.displayName, user.username, user.email, user.phone]
        .join(" ")
        .toLowerCase();
      if (haystack.includes(query)) {
        out.push({
          key: `user-${user.userId}`,
          section: "users",
          title: user.displayName || user.username || user.email || "Customer",
          subtitle: user.email || user.userId,
          group: "Customers",
        });
      }
      if (out.length >= 24) break;
    }
    for (const order of data.orders) {
      if ((order.customerName + order.customerEmail + order.imei).toLowerCase().includes(query)) {
        out.push({
          key: `order-${order.id}`,
          section: "orders",
          title: `Order #${order.orderNo} · ${order.serviceName}`,
          subtitle: `${order.customerName} · ${order.status}`,
          group: "Orders",
        });
      } else if (`#${order.orderNo}`.includes(query) || String(order.orderNo) === query) {
        out.push({
          key: `order-${order.id}`,
          section: "orders",
          title: `Order #${order.orderNo} · ${order.serviceName}`,
          subtitle: `${order.customerName} · ${order.status}`,
          group: "Orders",
        });
      }
      if (out.length >= 40) break;
    }
    for (const service of data.services) {
      if ([service.name, service.brand, service.slug].join(" ").toLowerCase().includes(query)) {
        out.push({
          key: `service-${service.id}`,
          section: "services",
          title: service.name,
          subtitle: `${service.brand} · ${service.category}`,
          group: "Services",
        });
      }
      if (out.length >= 50) break;
    }
    for (const ticket of data.tickets) {
      if (
        [ticket.subject, ticket.customerName, ticket.customerEmail]
          .join(" ")
          .toLowerCase()
          .includes(query)
      ) {
        out.push({
          key: `ticket-${ticket.id}`,
          section: "support",
          title: ticket.subject,
          subtitle: `${ticket.customerName} · ${ticket.status}`,
          group: "Support",
        });
      }
      if (out.length >= 58) break;
    }
    return out.slice(0, 18);
  }, [search, data]);

  function go(section: AdminSectionId) {
    onSection(section);
    setSearch("");
    setSearchOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await onSignOut();
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <header className="adm-topbar">
      <button
        type="button"
        className="adm-icon-btn adm-menu-btn"
        onClick={onOpenMobile}
        aria-label="Open navigation"
      >
        <Menu aria-hidden="true" />
      </button>

      <div className="adm-topbar-title">
        <nav className="adm-breadcrumb" aria-label="Breadcrumb">
          <button type="button" onClick={() => go("overview")}>
            Admin
          </button>
          <ChevronRight aria-hidden="true" />
          <span>{sectionMeta.group === "security" ? "System" : "Operations"}</span>
          <ChevronRight aria-hidden="true" />
          <strong>{sectionMeta.label}</strong>
        </nav>
        <h1>{sectionMeta.label}</h1>
        <p>{sectionMeta.description}</p>
      </div>

      <div className="adm-topbar-actions">
        <div className="adm-global-search" ref={searchRef}>
          <div className="adm-search adm-search-topbar">
            <Search aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Search customers, orders, services…"
              aria-label="Global admin search"
              aria-expanded={searchOpen && search.trim().length >= 2}
            />
            {search ? (
              <button
                type="button"
                className="adm-search-clear"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X aria-hidden="true" />
              </button>
            ) : (
              <kbd>Ctrl K</kbd>
            )}
          </div>
          {searchOpen && search.trim().length >= 2 && (
            <div className="adm-search-pop" role="listbox" aria-label="Search results">
              {hits.length === 0 ? (
                <p className="adm-pop-empty">No customers, orders, services or tickets match.</p>
              ) : (
                hits.map((hit) => (
                  <button
                    key={hit.key}
                    type="button"
                    role="option"
                    aria-selected={false}
                    className="adm-search-hit"
                    onClick={() => go(hit.section)}
                  >
                    <span>
                      <em>{hit.group}</em>
                      <strong>{hit.title}</strong>
                      <small>{hit.subtitle}</small>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className={`adm-maint-chip ${maintenance.enabled ? "is-on" : "is-off"}`}
          onClick={() => go("maintenance")}
          title="Open maintenance settings"
        >
          <i aria-hidden="true" />
          <span>Maintenance {maintenance.enabled ? "ON" : "OFF"}</span>
        </button>

        <div className="adm-pop-wrap" ref={notifyRef}>
          <button
            type="button"
            className="adm-icon-btn adm-notify-btn"
            onClick={() => setNotificationsOpen((open) => !open)}
            aria-label={`Notifications: ${notifications.length} pending`}
            aria-haspopup="menu"
            aria-expanded={notificationsOpen}
          >
            <Bell aria-hidden="true" />
            {notifications.length > 0 && (
              <span className="adm-notify-badge">
                {notifications.length > 99 ? "99+" : notifications.length}
              </span>
            )}
          </button>
          {notificationsOpen && (
            <div className="adm-pop-panel adm-notify-panel" role="menu">
              <div className="adm-pop-head">
                <div>
                  <strong>Pending work</strong>
                  <span>{notifications.length} item(s) need attention</span>
                </div>
              </div>
              {notifications.length === 0 ? (
                <p className="adm-pop-empty">
                  Everything is clear. No pending orders, deposits or tickets.
                </p>
              ) : (
                <ul className="adm-notify-list">
                  {notifications.map((item) => (
                    <li key={item.id}>
                      <button type="button" role="menuitem" onClick={() => go(item.section)}>
                        <span className="adm-notify-icon">
                          {item.section === "orders" ? (
                            <ShoppingBag aria-hidden="true" />
                          ) : item.section === "payments" ? (
                            <Wallet aria-hidden="true" />
                          ) : (
                            <Headphones aria-hidden="true" />
                          )}
                        </span>
                        <span>
                          <strong>{item.title}</strong>
                          <small>{item.detail}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="adm-pop-foot">
                <button type="button" onClick={() => go("orders")}>
                  <ShoppingBag aria-hidden="true" /> Orders
                </button>
                <button type="button" onClick={() => go("payments")}>
                  <Wallet aria-hidden="true" /> Deposits
                </button>
                <button type="button" onClick={() => go("support")}>
                  <Headphones aria-hidden="true" /> Support
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          className="adm-icon-btn"
          onClick={onRefresh}
          aria-label="Refresh dashboard data"
          title="Refresh data"
          disabled={refreshing}
        >
          <RefreshCw className={refreshing ? "adm-spin" : ""} aria-hidden="true" />
        </button>

        <div className="adm-profile" ref={profileRef}>
          <button
            type="button"
            className="adm-profile-trigger"
            onClick={() => setProfileOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={profileOpen}
          >
            <span className="adm-avatar" aria-hidden="true">
              {initials(adminName, adminEmail)}
            </span>
            <span className="adm-profile-text">
              <strong>{adminName || "Administrator"}</strong>
              <span>{adminEmail}</span>
            </span>
            <ChevronDown aria-hidden="true" />
          </button>
          {profileOpen && (
            <div className="adm-profile-menu" role="menu">
              <div className="adm-profile-menu-head">
                <span className="adm-avatar adm-avatar-lg" aria-hidden="true">
                  {initials(adminName, adminEmail)}
                </span>
                <div>
                  <strong>{adminName || "Administrator"}</strong>
                  <span>{adminEmail}</span>
                  <em>
                    <ShieldCheck aria-hidden="true" /> Verified administrator
                  </em>
                </div>
              </div>
              <button
                type="button"
                role="menuitem"
                className="adm-profile-item"
                onClick={() => go("audit")}
              >
                <ScrollText aria-hidden="true" /> Audit log
              </button>
              <button
                type="button"
                role="menuitem"
                className="adm-profile-item"
                onClick={() => {
                  setProfileOpen(false);
                  onPassword();
                }}
              >
                <KeyRound aria-hidden="true" /> Change password
              </button>
              <button
                type="button"
                role="menuitem"
                className="adm-profile-item"
                onClick={() => {
                  setProfileOpen(false);
                  onRefresh();
                }}
              >
                <RefreshCw aria-hidden="true" /> Refresh data
              </button>
              <div className="adm-profile-divider" />
              <button
                type="button"
                role="menuitem"
                className="adm-profile-item adm-profile-signout"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
              >
                {signingOut ? (
                  <Loader2 className="adm-spin" aria-hidden="true" />
                ) : (
                  <LogOut aria-hidden="true" />
                )}
                {signingOut ? "Signing out…" : "Sign out securely"}
              </button>
              <p className="adm-profile-id">Account ID · {adminUserId.slice(0, 8)}</p>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function AdminQuickBar({ onNavigate }: { onNavigate: (section: AdminSectionId) => void }) {
  return (
    <div className="adm-quickbar" aria-label="Quick navigation">
      <button type="button" onClick={() => onNavigate("users")}>
        <Users aria-hidden="true" /> Customers
      </button>
      <button type="button" onClick={() => onNavigate("services")}>
        <Wrench aria-hidden="true" /> Services
      </button>
      <button type="button" onClick={() => onNavigate("refunds")}>
        <Wallet aria-hidden="true" /> Refunds
      </button>
    </div>
  );
}
