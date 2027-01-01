import type { MaintenanceState } from "@/lib/maintenance";
import { AdminBrand, AdminNavList, type AdminShellCounts } from "./AdminSidebar";
import type { AdminSectionId } from "./navigation";

export function AdminMobileNavigation({
  open,
  section,
  adminLogoUrl,
  maintenance,
  counts,
  onSelect,
  onClose,
}: {
  open: boolean;
  section: AdminSectionId;
  adminLogoUrl?: string | undefined;
  maintenance: MaintenanceState;
  counts: AdminShellCounts;
  onSelect: (section: AdminSectionId) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div
        className={`adm-sidebar-backdrop ${open ? "is-open" : ""}`}
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        className={`adm-sidebar adm-sidebar-mobile ${open ? "is-open" : ""}`}
        aria-label="Mobile administrator navigation"
        aria-hidden={!open}
      >
        <AdminBrand logoUrl={adminLogoUrl} collapsed={false} onCloseMobile={onClose} />
        <AdminNavList
          section={section}
          collapsed={false}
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
        </div>
      </aside>
    </>
  );
}
