import { ChevronLeft, ChevronRight, LockKeyhole } from "lucide-react";
import type { MaintenanceState } from "@/lib/maintenance";
import { ADMIN_SECTIONS, type AdminSectionId, type SectionMeta } from "./navigation";

export type AdminShellCounts = {
  pendingOrders: number;
  pendingDeposits: number;
  openTickets: number;
};

function BrandMark({ logoUrl }: { logoUrl?: string | undefined }) {
  if (logoUrl) {
    return (
      <span className="adm-brand-mark adm-brand-mark-img" aria-hidden="true">
        <img src={logoUrl} alt="" />
      </span>
    );
  }
  return (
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
  );
}

export function AdminNavList({
  section,
  collapsed,
  maintenance,
  counts,
  onSelect,
}: {
  section: AdminSectionId;
  collapsed: boolean;
  maintenance: MaintenanceState;
  counts: AdminShellCounts;
  onSelect: (section: AdminSectionId) => void;
}) {
  const workspace = ADMIN_SECTIONS.filter((item) => item.group === "workspace");
  const security = ADMIN_SECTIONS.filter((item) => item.group === "security");

  function badgeFor(id: AdminSectionId): number | null {
    if (id === "orders" && counts.pendingOrders > 0) return counts.pendingOrders;
    if (id === "payments" && counts.pendingDeposits > 0) return counts.pendingDeposits;
    if (id === "support" && counts.openTickets > 0) return counts.openTickets;
    return null;
  }

  function renderItem(item: SectionMeta) {
    const Icon = item.icon;
    const active = item.id === section;
    const badge = badgeFor(item.id);
    return (
      <button
        key={item.id}
        type="button"
        className={`adm-nav-item ${active ? "is-active" : ""}`}
        onClick={() => onSelect(item.id)}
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
    <nav className="adm-nav" aria-label="Sections">
      <span className="adm-nav-title">Operations</span>
      {workspace.map(renderItem)}
      <span className="adm-nav-title">System &amp; security</span>
      {security.map(renderItem)}
    </nav>
  );
}

export function AdminBrand({
  logoUrl,
  collapsed,
  onCloseMobile,
}: {
  logoUrl?: string | undefined;
  collapsed: boolean;
  onCloseMobile?: (() => void) | undefined;
}) {
  return (
    <div className="adm-brand">
      {logoUrl ? (
        <span className="adm-brand-logo-img" aria-hidden="true">
          <img src={logoUrl} alt="" />
        </span>
      ) : (
        <BrandMark />
      )}
      <span className="adm-brand-text">
        <strong>TECHFIX UNLOCKER</strong>
        <span>HUB · Admin Console</span>
      </span>
      {onCloseMobile && (
        <button
          type="button"
          className="adm-sidebar-close"
          onClick={onCloseMobile}
          aria-label="Close navigation"
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
      {!collapsed && !onCloseMobile && (
        <span className="adm-side-chip" title="Administrator-only area">
          <LockKeyhole aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

export function AdminSidebar({
  section,
  collapsed,
  adminLogoUrl,
  maintenance,
  counts,
  onSelect,
  onToggleCollapse,
}: {
  section: AdminSectionId;
  collapsed: boolean;
  adminLogoUrl?: string | undefined;
  maintenance: MaintenanceState;
  counts: AdminShellCounts;
  onSelect: (section: AdminSectionId) => void;
  onToggleCollapse: () => void;
}) {
  return (
    <aside
      className="adm-sidebar adm-sidebar-desktop"
      aria-label="Administrator console navigation"
    >
      <AdminBrand logoUrl={adminLogoUrl} collapsed={collapsed} />
      <AdminNavList
        section={section}
        collapsed={collapsed}
        maintenance={maintenance}
        counts={counts}
        onSelect={onSelect}
      />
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
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight aria-hidden="true" /> : <ChevronLeft aria-hidden="true" />}
          <span>{collapsed ? "" : "Collapse sidebar"}</span>
        </button>
      </div>
    </aside>
  );
}
