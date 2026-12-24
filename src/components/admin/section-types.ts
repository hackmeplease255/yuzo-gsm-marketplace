import type { AdminDashboardData } from "@/lib/admin.functions";
import type { AdminSectionId } from "./admin-shell";

export type AdminSectionProps = {
  data: AdminDashboardData;
  refresh: () => Promise<void>;
  currentAdminId: string;
  onNavigate: (section: AdminSectionId) => void;
};
