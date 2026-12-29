import { useEffect, useState } from "react";
import { createFileRoute, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2, LogOut, RefreshCw, ShieldAlert } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getAdminDashboard, getAdminIdentity, type AdminIdentity } from "@/lib/admin.functions";
import { AdminShell, type AdminSectionId } from "@/components/admin/admin-shell";
import { OverviewSection } from "@/components/admin/overview-section";
import { UsersSection } from "@/components/admin/users-section";
import { OrdersSection } from "@/components/admin/orders-section";
import { ServicesSection } from "@/components/admin/services-section";
import { PaymentsSection } from "@/components/admin/payments-section";
import { SupportSection } from "@/components/admin/support-section";
import { AdminsSection } from "@/components/admin/admins-section";
import { MaintenanceSection } from "@/components/admin/maintenance-section";
import { AuditSection } from "@/components/admin/audit-section";
import { DEFAULT_MAINTENANCE_STATE } from "@/lib/maintenance";

const dashboardQuery = queryOptions({
  queryKey: ["admin", "dashboard"],
  queryFn: () => getAdminDashboard(),
  staleTime: 10_000,
  retry: 1,
});

const SECTION_IDS: AdminSectionId[] = [
  "overview",
  "users",
  "orders",
  "services",
  "payments",
  "support",
  "admins",
  "maintenance",
  "audit",
];

function readHashSection(): AdminSectionId {
  if (typeof window === "undefined") return "overview";
  const hash = window.location.hash.replace(/^#/, "") as AdminSectionId;
  return SECTION_IDS.includes(hash) ? hash : "overview";
}

export const Route = createFileRoute("/admin/")({
  ssr: false,
  beforeLoad: async (): Promise<{ adminIdentity: AdminIdentity }> => {
    // Verified against public.user_roles on the server; the dashboard's own
    // server functions repeat this check and PostgreSQL enforces every write.
    const identity = await getAdminIdentity().catch(() => null);
    if (!identity?.isAdmin) throw redirect({ to: "/admin/login" });
    return { adminIdentity: identity };
  },
  component: AdminDashboard,
});

function BootScreen({
  tone,
  title,
  message,
  children,
}: {
  tone: "loading" | "error";
  title: string;
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="adm-boot" role={tone === "error" ? "alert" : "status"} aria-live="polite">
      <div className="adm-boot-card">
        <span className="adm-brand-mark adm-boot-mark" aria-hidden="true">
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
        <p className="adm-boot-brand">
          TECHFIX UNLOCKER <b>HUB</b>
        </p>
        <div className={`adm-boot-icon adm-boot-${tone}`}>
          {tone === "loading" ? (
            <Loader2 className="adm-spin" aria-hidden="true" />
          ) : (
            <AlertTriangle aria-hidden="true" />
          )}
        </div>
        <h1>{title}</h1>
        <p>{message}</p>
        {tone === "loading" && (
          <div className="adm-boot-skeleton" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function AdminDashboard() {
  const { adminIdentity } = Route.useRouteContext();
  const router = useRouter();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [section, setSection] = useState<AdminSectionId>(readHashSection);
  const [refreshing, setRefreshing] = useState(false);

  const query = useQuery(dashboardQuery);
  const refreshFailed = query.isError && !!query.data;
  const refreshErrorMessage = query.error instanceof Error ? query.error.message : "unknown error";

  useEffect(() => {
    function onHashChange() {
      setSection(readHashSection());
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function selectSection(next: AdminSectionId) {
    setSection(next);
    try {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${next === "overview" ? "" : `#${next}`}`,
      );
    } catch {
      /* history unavailable */
    }
    document.getElementById("adm-main")?.scrollTo?.({ top: 0 });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function refresh() {
    setRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] }),
        router.invalidate(),
      ]);
    } catch {
      /* refetch errors are surfaced by the query state */
    } finally {
      setRefreshing(false);
    }
  }

  async function signOut() {
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error("Unable to sign out securely. Please try again.");
    await navigate({ to: "/admin/login", replace: true });
  }

  if (query.isPending) {
    return (
      <BootScreen
        tone="loading"
        title="Opening the administrator console"
        message="Verifying your administrator session and loading live storefront data…"
      />
    );
  }

  if (query.isError || !query.data) {
    const message =
      query.error instanceof Error ? query.error.message : "Unable to load dashboard data.";
    return (
      <BootScreen
        tone="error"
        title="Administrator data unavailable"
        message={
          /administrator access required/i.test(message)
            ? "Your account no longer has administrator access. Sign in with an administrator account to continue."
            : message
        }
      >
        <div className="adm-boot-actions">
          <button
            type="button"
            className="adm-btn adm-btn-primary"
            onClick={() => void query.refetch()}
          >
            <RefreshCw aria-hidden="true" /> Try again
          </button>
          <button
            type="button"
            className="adm-btn adm-btn-ghost-dark"
            onClick={() => void signOut().catch(() => undefined)}
          >
            <LogOut aria-hidden="true" /> Sign out
          </button>
        </div>
        <p className="adm-boot-hint">
          <ShieldAlert aria-hidden="true" /> Access is restricted to verified administrators.
        </p>
      </BootScreen>
    );
  }

  const data = query.data;
  const maintenance = data.maintenance ?? DEFAULT_MAINTENANCE_STATE;
  const me = data.users.find((user) => user.userId === adminIdentity.userId);
  const adminName = me?.displayName || me?.username || adminIdentity.email || "Administrator";
  const adminEmail = adminIdentity.email || me?.email || "";

  const counts = {
    pendingOrders: data.orders.filter((order) => order.status === "pending").length,
    pendingDeposits: data.deposits.filter((deposit) => deposit.status === "pending").length,
    openTickets: data.tickets.filter((ticket) => ticket.status !== "resolved").length,
  };

  const shared = {
    data,
    refresh,
    currentAdminId: adminIdentity.userId,
    onNavigate: selectSection,
  };

  return (
    <AdminShell
      section={section}
      onSection={selectSection}
      adminName={adminName}
      adminEmail={adminEmail}
      adminUserId={adminIdentity.userId}
      maintenance={maintenance}
      counts={counts}
      refreshing={refreshing || query.isFetching}
      onRefresh={() => void refresh()}
      onSignOut={signOut}
    >
      {refreshFailed && (
        <div className="adm-note adm-note-red adm-mt-0">
          <AlertTriangle aria-hidden="true" />
          <p>Showing the last loaded data. Refresh failed: {refreshErrorMessage}</p>
        </div>
      )}
      {section === "overview" && <OverviewSection {...shared} />}
      {section === "users" && <UsersSection {...shared} />}
      {section === "orders" && <OrdersSection {...shared} />}
      {section === "services" && <ServicesSection {...shared} />}
      {section === "payments" && <PaymentsSection {...shared} />}
      {section === "support" && <SupportSection {...shared} />}
      {section === "admins" && <AdminsSection {...shared} />}
      {section === "maintenance" && <MaintenanceSection {...shared} />}
      {section === "audit" && <AuditSection {...shared} />}
    </AdminShell>
  );
}
