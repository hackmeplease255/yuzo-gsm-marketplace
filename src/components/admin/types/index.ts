import type {
  AdminDashboardData,
  AdminRefundRow,
  AdminService,
  AdminUserRow,
} from "@/lib/admin/admin.functions";
import type { AdminSectionId } from "../layout/AdminShell";

export type AdminSectionProps = {
  data: AdminDashboardData;
  refresh: () => Promise<void>;
  currentAdminId: string;
  onNavigate: (section: AdminSectionId) => void;
};

export type { AdminRefundRow, AdminService, AdminUserRow };
