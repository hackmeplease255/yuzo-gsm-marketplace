import {
  Headphones,
  LayoutDashboard,
  Palette,
  Power,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type AdminSectionId =
  | "overview"
  | "users"
  | "orders"
  | "services"
  | "payments"
  | "refunds"
  | "support"
  | "branding"
  | "admins"
  | "maintenance"
  | "audit";

export const ADMIN_SECTION_IDS: AdminSectionId[] = [
  "overview",
  "users",
  "orders",
  "services",
  "payments",
  "refunds",
  "support",
  "branding",
  "admins",
  "maintenance",
  "audit",
];

export type SectionMeta = {
  id: AdminSectionId;
  label: string;
  description: string;
  icon: LucideIcon;
  group: "workspace" | "security";
};

export const ADMIN_SECTIONS: SectionMeta[] = [
  {
    id: "overview",
    label: "Dashboard Overview",
    description: "Business analytics for customers, orders, revenue, wallets and activity",
    icon: LayoutDashboard,
    group: "workspace",
  },
  {
    id: "users",
    label: "Customer Management",
    description: "Search customers, review accounts, edit profiles and manage suspensions",
    icon: Users,
    group: "workspace",
  },
  {
    id: "orders",
    label: "Orders",
    description: "Review every order, update statuses and reply to customers",
    icon: ShoppingBag,
    group: "workspace",
  },
  {
    id: "services",
    label: "Services & Catalogue",
    description: "Manage services, prices, artwork, availability and archiving",
    icon: Wrench,
    group: "workspace",
  },
  {
    id: "payments",
    label: "Wallet & Payments",
    description: "Verify deposits, monitor balances and inspect wallet transactions",
    icon: Wallet,
    group: "workspace",
  },
  {
    id: "refunds",
    label: "Refund Management",
    description: "Issue safe manual refunds, wallet corrections and review refund history",
    icon: RotateCcw,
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
    id: "branding",
    label: "Branding & Settings",
    description: "Manage logos, favicon, login artwork and public website identity",
    icon: Palette,
    group: "security",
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
    label: "Audit Logs",
    description: "Immutable history of services, customers, funds, roles and system changes",
    icon: ScrollText,
    group: "security",
  },
];

export const ADMIN_SECTION_MAP = new Map(ADMIN_SECTIONS.map((section) => [section.id, section]));
