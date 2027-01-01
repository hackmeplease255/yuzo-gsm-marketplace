import { useEffect, useState, type ReactNode } from "react";
import { Power } from "lucide-react";
import { toast } from "sonner";
import type { AdminDashboardData } from "@/lib/admin/admin.functions";
import type { MaintenanceState } from "@/lib/maintenance";
import { useBodyLock, useEscape } from "../components/primitives";
import { ChangePasswordDialog } from "../components/ChangePasswordDialog";
import { AdminSidebar, type AdminShellCounts } from "./AdminSidebar";
import { AdminTopbar } from "./AdminTopbar";
import { AdminMobileNavigation } from "./AdminMobileNavigation";
import { ADMIN_SECTION_MAP, type AdminSectionId } from "./navigation";

export type { AdminSectionId } from "./navigation";
export { ADMIN_SECTIONS, ADMIN_SECTION_IDS } from "./navigation";
export type { AdminShellCounts } from "./AdminSidebar";

const COLLAPSE_KEY = "tfx-admin-sidebar-collapsed";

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
  data,
  adminLogoUrl,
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
  data: AdminDashboardData;
  adminLogoUrl?: string | undefined;
  refreshing?: boolean;
  onRefresh: () => void;
  onSignOut: () => Promise<void>;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  }, [collapsed]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useBodyLock(mobileOpen);
  useEscape(() => setMobileOpen(false), mobileOpen);

  const current = ADMIN_SECTION_MAP.get(section) ?? ADMIN_SECTION_MAP.get("overview")!;

  function select(id: AdminSectionId) {
    onSection(id);
    setMobileOpen(false);
  }

  async function handleSignOut() {
    try {
      await onSignOut();
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Unable to sign out. Please try again.",
      );
      throw caught;
    }
  }

  return (
    <div
      className={`adm-root ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-drawer-open" : ""}`}
    >
      <a href="#adm-main" className="adm-skip">
        Skip to dashboard content
      </a>

      <AdminSidebar
        section={section}
        collapsed={collapsed}
        adminLogoUrl={adminLogoUrl}
        maintenance={maintenance}
        counts={counts}
        onSelect={select}
        onToggleCollapse={() => setCollapsed((value) => !value)}
      />
      <AdminMobileNavigation
        open={mobileOpen}
        section={section}
        adminLogoUrl={adminLogoUrl}
        maintenance={maintenance}
        counts={counts}
        onSelect={select}
        onClose={() => setMobileOpen(false)}
      />

      <div className="adm-main-wrap">
        <AdminTopbar
          sectionMeta={current}
          data={data}
          maintenance={maintenance}
          adminName={adminName}
          adminEmail={adminEmail}
          adminUserId={adminUserId}
          refreshing={refreshing}
          onOpenMobile={() => setMobileOpen(true)}
          onSection={select}
          onRefresh={onRefresh}
          onSignOut={handleSignOut}
          onPassword={() => setPasswordOpen(true)}
        />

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
              <Power aria-hidden="true" /> Manage maintenance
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
