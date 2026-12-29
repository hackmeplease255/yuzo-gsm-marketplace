import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headphones,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Power,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useBodyLock, useEscape, initials } from "./admin-ui";
import { ChangePasswordDialog } from "./change-password-dialog";
import type { MaintenanceState } from "@/lib/maintenance";

export type AdminSectionId =
  | "overview"
  | "users"
  | "orders"
  | "services"
  | "payments"
  | "support"
  | "admins"
  | "maintenance"
  | "audit";

type SectionMeta = {
  id: AdminSectionId;
  label: string;
  description: string;
  icon: LucideIcon;
  group: "workspace" | "security";
};

export const ADMIN_SECTIONS: SectionMeta[] = [
  {
    id: "overview",
    label: "Overview",
    description: "Live storefront performance, orders, revenue and activity",
    icon: LayoutDashboard,
    group: "workspace",
  },
  {
    id: "users",
    label: "User Management",
    description: "Search customer accounts, review profiles and manage access",
    icon: Users,
    group: "workspace",
  },
  {
    id: "orders",
    label: "Order Management",
    description: "Review every order, update statuses and reply to customers",
    icon: ShoppingBag,
    group: "workspace",
  },
  {
    id: "services",
    label: "Services & Pricing",
    description: "Control Tool Rental and Activation prices, availability and services",
    icon: Wrench,
    group: "workspace",
  },
  {
    id: "payments",
    label: "Wallet & Payments",
    description: "Wallet balances, deposit verification, transactions and statuses",
    icon: Wallet,
    group: "workspace",
  },
  {
    id: "support",
    label: "Support Tickets",
    description: "Respond to customers and track support request statuses",
    icon: Headphones,
    group: "workspace",
  },
  {
    id: "admins",
    label: "Administrators",
    description: "Review administrators, grant or revoke console access",
    icon: ShieldCheck,
    group: "security",
  },
  {
    id: "maintenance",
    label: "Maintenance Mode",
    description: "Enable system maintenance and control the public notice",
    icon: Power,
    group: "security",
  },
  {
    id: "audit",
    label: "Audit Log",
    description: "Immutable history of price, order, role and system changes",
    icon: ScrollText,
    group: "security",
  },
];

const SECTION_MAP = new Map(ADMIN_SECTIONS.map((section) => [section.id, section]));
const COLLAPSE_KEY = "tfx-admin-sidebar-collapsed";

export type AdminShellCounts = {
  pendingOrders: number;
  pendingDeposits: number;
  openTickets: number;
};

function readCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

export function AdminShell({
  section,
  onSection,
  adminName,
  adminEmail,
  adminUserId,
  maintenance,
  counts,
  refreshing = false,
  onRefresh,
  onSignOut,
  children,
}: {
  section: AdminSectionId;
  onSection: (section: AdminSectionId) => void;
  adminName: string;
  adminEmail: string;
  adminUserId: string;
  maintenance: MaintenanceState;
  counts: AdminShellCounts;
  refreshing?: boolean;
  onRefresh: () => void;
  onSignOut: () => Promise<void>;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  }, [collapsed]);

  useEffect(() => {
    if (!profileOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [profileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useBodyLock(mobileOpen);
  useEscape(() => setProfileOpen(false), profileOpen);

  const current = SECTION_MAP.get(section) ?? ADMIN_SECTIONS[0]!;
  const workspace = ADMIN_SECTIONS.filter((item) => item.group === "workspace");
  const security = ADMIN_SECTIONS.filter((item) => item.group === "security");

  function select(id: AdminSectionId) {
    onSection(id);
    setMobileOpen(false);
    setProfileOpen(false);
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await onSignOut();
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Unable to sign out. Please try again.",
      );
      setSigningOut(false);
    }
  }

  function badgeFor(id: AdminSectionId): number | null {
    if (id === "orders" && counts.pendingOrders > 0) return counts.pendingOrders;
    if (id === "payments" && counts.pendingDeposits > 0) return counts.pendingDeposits;
    if (id === "support" && counts.openTickets > 0) return counts.openTickets;
    return null;
  }

  function renderNavItem(item: SectionMeta) {
    const Icon = item.icon;
    const active = item.id === section;
    const badge = badgeFor(item.id);
    return (
      <button
        key={item.id}
        type="button"
        className={`adm-nav-item ${active ? "is-active" : ""}`}
        onClick={() => select(item.id)}
        aria-current={active ? "page" : undefined}
        title={collapsed ? item.label : undefined}
      >
        <span className="adm-nav-icon">
          <Icon aria-hidden="true" />
        </span>
        <span className="adm-nav-label">{item.label}</span>
        {badge !== null && <span className="adm-nav-badge">{badge > 99 ? "99+" : badge}</span>}
        {item.id === "maintenance" && (
          <span
            className={`adm-nav-dot ${maintenance.enabled ? "is-on" : "is-off"}`}
            title={maintenance.enabled ? "Maintenance is ON" : "Maintenance is OFF"}
            aria-label={maintenance.enabled ? "Maintenance is ON" : "Maintenance is OFF"}
          />
        )}
      </button>
    );
  }

  return (
    <div
      className={`adm-root ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-drawer-open" : ""}`}
    >
      <a href="#adm-main" className="adm-skip">
        Skip to dashboard content
      </a>

      <div
        className="adm-sidebar-backdrop"
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
      />

      <aside className="adm-sidebar" aria-label="Administrator console navigation">
        <div className="adm-brand">
          <span className="adm-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48">
              <path
                d="M14 20v-7a10 10 0 0 1 19-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path d="M6 20h33l-5 23H11z" fill="currentColor" />
              <path d="m27 23-9 11h7l-4 8 14-14h-8z" fill="#0b1730" />
            </svg>
          </span>
          <span className="adm-brand-text">
            <strong>TECHFIX UNLOCKER</strong>
            <span>Administrator Console</span>
          </span>
          <button
            type="button"
            className="adm-sidebar-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <nav className="adm-nav" aria-label="Sections">
          <span className="adm-nav-title">Workspace</span>
          {workspace.map(renderNavItem)}
          <span className="adm-nav-title">Security &amp; system</span>
          {security.map(renderNavItem)}
        </nav>

        <div className="adm-sidebar-foot">
          <div className={`adm-side-status ${maintenance.enabled ? "is-on" : "is-off"}`}>
            <span className="adm-side-status-dot" aria-hidden="true" />
            <span className="adm-side-status-text">
              <strong>{maintenance.enabled ? "Maintenance ON" : "Storefront live"}</strong>
              <span>
                {maintenance.enabled ? "Customers are blocked" : "All systems accepting orders"}
              </span>
            </span>
          </div>
          <button
            type="button"
            className="adm-collapse-btn"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight aria-hidden="true" /> : <ChevronLeft aria-hidden="true" />}
            <span>{collapsed ? "" : "Collapse sidebar"}</span>
          </button>
        </div>
      </aside>

      <div className="adm-main-wrap">
        <header className="adm-topbar">
          <button
            type="button"
            className="adm-icon-btn adm-menu-btn"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu aria-hidden="true" />
          </button>
          <div className="adm-topbar-title">
            <h1>{current.label}</h1>
            <p>{current.description}</p>
          </div>
          <div className="adm-topbar-actions">
            <button
              type="button"
              className={`adm-maint-chip ${maintenance.enabled ? "is-on" : "is-off"}`}
              onClick={() => select("maintenance")}
              title="Open maintenance settings"
            >
              <i aria-hidden="true" />
              <span>Maintenance {maintenance.enabled ? "ON" : "OFF"}</span>
            </button>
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
                    onClick={() => select("audit")}
                  >
                    <ScrollText aria-hidden="true" /> Audit log
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="adm-profile-item"
                    onClick={() => {
                      setProfileOpen(false);
                      setPasswordOpen(true);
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

        {maintenance.enabled && (
          <div className="adm-maint-banner" role="status">
            <span className="adm-maint-banner-dot" aria-hidden="true" />
            <p>
              <strong>System maintenance mode is active.</strong> Customers cannot access the
              storefront, login, orders or wallet. You can keep managing services and switch
              maintenance off here.
            </p>
            <button
              type="button"
              className="adm-btn adm-btn-warning adm-btn-sm"
              onClick={() => select("maintenance")}
            >
              Manage maintenance
            </button>
          </div>
        )}

        <main id="adm-main" className="adm-content" tabIndex={-1}>
          {children}
        </main>
      </div>

      {passwordOpen && (
        <ChangePasswordDialog adminEmail={adminEmail} onClose={() => setPasswordOpen(false)} />
      )}
    </div>
  );
}
