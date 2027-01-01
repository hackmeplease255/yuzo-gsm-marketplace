import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Service } from "@/lib/marketplace";
import { normalizeMaintenanceState, type MaintenanceState } from "@/lib/maintenance";
import {
  adjustWalletSchema,
  deleteServiceSchema,
  maintenanceSchema,
  refundOrderSchema,
  saveServiceSchema,
  serviceArchiveSchema,
  setAdminRoleSchema,
  suspendCustomerSchema,
  updateBrandingSchema,
  updateCustomerProfileSchema,
  updateOrderStatusSchema,
  updateServicePriceSchema,
  updateTicketSchema,
} from "./admin.schemas";
import {
  assertAdmin,
  loose,
  NO_ADMIN_CAPABILITIES,
  readCapabilities,
  requireCapability,
  type AdminAuthContext,
  type AdminCapabilities,
} from "./admin.permissions";
import { DEFAULT_PUBLIC_BRANDING, type PublicBranding } from "./admin.server";

export type { AdminCapabilities } from "./admin.permissions";

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function str(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function rowsOf(payload: unknown): Record<string, unknown>[] {
  return Array.isArray(payload)
    ? payload.filter((row): row is Record<string, unknown> => !!row && typeof row === "object")
    : [];
}

export type AdminService = Service & {
  artwork_url?: string;
  brand_logo_url?: string;
  archived_at?: string | null;
};

export type AdminUserRow = {
  userId: string;
  email: string;
  displayName: string;
  username: string;
  phone: string;
  joinedAt: string;
  lastSignInAt: string | null;
  emailConfirmed: boolean;
  banned: boolean;
  isAdmin: boolean;
  walletAvailable: number;
  walletLocked: number;
  totalDeposits: number;
  totalSpent: number;
  ordersCount: number;
  ordersSpent: number;
};

export type AdminOrderHistoryEntry = {
  status: string;
  at: string;
  label: string;
};

export type AdminOrderRow = {
  id: string;
  orderNo: number;
  userId: string;
  serviceId: string;
  serviceName: string;
  category: string;
  amount: number;
  status: string;
  imei: string;
  note: string;
  adminReply: string;
  expiresAt: string | null;
  history: AdminOrderHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  customerEmail: string;
  customerName: string;
};

export type AdminDepositRow = {
  id: string;
  userId: string;
  amount: number;
  method: string;
  reference: string;
  status: string;
  createdAt: string;
  reviewedAt: string | null;
  customerEmail: string;
  customerName: string;
};

export type AdminTransactionRow = {
  id: string;
  userId: string;
  kind: string;
  amount: number;
  description: string;
  orderId: string | null;
  createdAt: string;
  customerEmail: string;
  customerName: string;
};

export type AdminTicketRow = {
  id: string;
  userId: string;
  subject: string;
  message: string;
  orderNo: number | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  adminReply: string;
  customerEmail: string;
  customerName: string;
};

export type AdminAuditDetailValue = string | number | boolean | null;

export type AdminAuditRow = {
  id: string;
  actorId: string | null;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  details: Record<string, AdminAuditDetailValue>;
  createdAt: string;
};

export type AdminBranding = {
  logoUrl: string;
  compactLogoUrl: string;
  faviconUrl: string;
  adminLogoUrl: string;
  authArtworkUrl: string;
  updatedAt: string | null;
};

export type AdminRefundRow = {
  id: string;
  orderId: string;
  userId: string;
  amount: number;
  reason: string;
  adminId: string | null;
  createdAt: string;
  customerEmail: string;
  customerName: string;
  orderNo: number | null;
};

export type AdminAdjustmentRow = {
  id: string;
  userId: string;
  adminId: string | null;
  direction: string;
  amount: number;
  reason: string;
  reference: string;
  createdAt: string;
  customerEmail: string;
  customerName: string;
};

export type AdminSuspensionRow = {
  id: string;
  userId: string;
  adminId: string | null;
  action: string;
  reason: string;
  suspendedUntil: string | null;
  createdAt: string;
  customerEmail: string;
  customerName: string;
};

/** JSONB audit details flattened to values TanStack Start can serialize to the client. */
function parseAuditDetails(value: unknown): Record<string, AdminAuditDetailValue> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, AdminAuditDetailValue> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (raw == null) out[key] = null;
    else if (typeof raw === "string" || typeof raw === "number" || typeof raw === "boolean") {
      out[key] = raw;
    } else out[key] = JSON.stringify(raw);
  }
  return out;
}

export type AdminDashboardData = {
  fetchedAt: string;
  maintenance: MaintenanceState;
  capabilities: AdminCapabilities;
  branding: AdminBranding;
  users: AdminUserRow[];
  orders: AdminOrderRow[];
  services: AdminService[];
  deposits: AdminDepositRow[];
  transactions: AdminTransactionRow[];
  tickets: AdminTicketRow[];
  audit: AdminAuditRow[];
  refunds: AdminRefundRow[];
  adjustments: AdminAdjustmentRow[];
  suspensions: AdminSuspensionRow[];
};

export type AdminIdentity = {
  isAdmin: boolean;
  userId: string;
  email: string;
};

/** Public maintenance status used by the root maintenance gate. */
export const getMaintenanceState = createServerFn({ method: "GET" }).handler(async () => {
  const { readMaintenanceState } = await import("./admin.server");
  return readMaintenanceState();
});

/** Public branding used by the storefront header, login artwork and favicon. */
export const getPublicBranding = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicBranding> => {
    const { readPublicBranding } = await import("./admin.server");
    return readPublicBranding();
  },
);

/** Verifies the signed-in account against public.user_roles in PostgreSQL. */
export const getAdminIdentity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminIdentity> => {
    const role = await loose(context.supabase).rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (role.error) throw new Error(role.error.message);
    const claims = context.claims as { email?: string } | undefined;
    return {
      isAdmin: role.data === true,
      userId: context.userId,
      email: str(claims?.email),
    };
  });

function parseUser(raw: Record<string, unknown>): AdminUserRow {
  return {
    userId: str(raw["user_id"]),
    email: str(raw["email"]),
    displayName: str(raw["display_name"]),
    username: str(raw["username"]),
    phone: str(raw["phone"]),
    joinedAt: str(raw["joined_at"]),
    lastSignInAt: stringOrNull(raw["last_sign_in_at"]),
    emailConfirmed: raw["email_confirmed"] === true,
    banned: raw["banned"] === true,
    isAdmin: raw["is_admin"] === true,
    walletAvailable: num(raw["wallet_available"]),
    walletLocked: num(raw["wallet_locked"]),
    totalDeposits: num(raw["total_deposits"]),
    totalSpent: num(raw["total_spent"]),
    ordersCount: num(raw["orders_count"]),
    ordersSpent: num(raw["orders_spent"]),
  };
}

function parseHistory(value: unknown): AdminOrderHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object")
    .map((entry) => ({
      status: str(entry["status"]),
      at: str(entry["at"]),
      label: str(entry["label"]),
    }));
}

const EMPTY_BRANDING: AdminBranding = {
  logoUrl: "",
  compactLogoUrl: "",
  faviconUrl: "",
  adminLogoUrl: "",
  authArtworkUrl: "",
  updatedAt: null,
};

/** Everything the administrator dashboard needs, read under admin RLS. */
export const getAdminDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminDashboardData> => {
    await assertAdmin(context);
    const db = loose(context.supabase);
    const capabilities = await readCapabilities(context);
    const upgraded = capabilities.upgrade;

    const base = await Promise.all([
      db.rpc("admin_list_users"),
      db.from("orders").select("*").order("created_at", { ascending: false }).limit(1000),
      db.from("services").select("*").order("created_at").order("name"),
      db.from("deposit_requests").select("*").order("created_at", { ascending: false }).limit(1000),
      db
        .from("wallet_transactions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1000),
      db.from("support_tickets").select("*").order("created_at", { ascending: false }).limit(1000),
      db.from("admin_audit_log").select("*").order("created_at", { ascending: false }).limit(200),
    ]);

    const labels = [
      "accounts",
      "orders",
      "services",
      "deposits",
      "transactions",
      "support tickets",
      "audit log",
    ] as const;
    base.forEach((res, index) => {
      if (res.error) throw new Error(`Unable to load ${labels[index]}: ${res.error.message}`);
    });
    const [usersRes, ordersRes, servicesRes, depositsRes, txRes, ticketsRes, auditRes] = base;

    const optional = upgraded
      ? await Promise.all([
          db.from("site_branding").select("*").eq("id", 1).maybeSingle(),
          db.from("order_refunds").select("*").order("created_at", { ascending: false }).limit(500),
          db
            .from("wallet_adjustments")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(500),
          db
            .from("customer_suspensions")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(500),
        ])
      : [];
    const brandingRes = upgraded ? optional[0] : null;
    const refundsRes = upgraded ? optional[1] : null;
    const adjustmentsRes = upgraded ? optional[2] : null;
    const suspensionsRes = upgraded ? optional[3] : null;
    const optionalError = [brandingRes, refundsRes, adjustmentsRes, suspensionsRes].find(
      (res) => res?.error,
    )?.error;
    if (optionalError) {
      throw new Error(`Unable to load administrator upgrade data: ${optionalError.message}`);
    }

    const { readMaintenanceState } = await import("./admin.server");
    const maintenance = await readMaintenanceState();

    const users = rowsOf(usersRes.data).map(parseUser);
    const userMap = new Map(users.map((user) => [user.userId, user]));
    const customerOf = (userId: string) => {
      const user = userMap.get(userId);
      return {
        customerEmail: user?.email ?? "",
        customerName: user?.displayName || user?.username || user?.email || "Deleted customer",
      };
    };

    const orders: AdminOrderRow[] = rowsOf(ordersRes.data).map((raw) => {
      const userId = str(raw["user_id"]);
      return {
        id: str(raw["id"]),
        orderNo: num(raw["order_no"]),
        userId,
        serviceId: str(raw["service_id"]),
        serviceName: str(raw["service_name"]),
        category: str(raw["category"]),
        amount: num(raw["amount"]),
        status: str(raw["status"]),
        imei: str(raw["imei"]),
        note: str(raw["note"]),
        adminReply: str(raw["admin_reply"]),
        expiresAt: stringOrNull(raw["expires_at"]),
        history: parseHistory(raw["history"]),
        createdAt: str(raw["created_at"]),
        updatedAt: str(raw["updated_at"]),
        ...customerOf(userId),
      };
    });
    const orderMap = new Map(orders.map((order) => [order.id, order]));

    const deposits: AdminDepositRow[] = rowsOf(depositsRes.data).map((raw) => {
      const userId = str(raw["user_id"]);
      return {
        id: str(raw["id"]),
        userId,
        amount: num(raw["amount"]),
        method: str(raw["method"]),
        reference: str(raw["reference"]),
        status: str(raw["status"]),
        createdAt: str(raw["created_at"]),
        reviewedAt: stringOrNull(raw["reviewed_at"]),
        ...customerOf(userId),
      };
    });

    const transactions: AdminTransactionRow[] = rowsOf(txRes.data).map((raw) => {
      const userId = str(raw["user_id"]);
      return {
        id: str(raw["id"]),
        userId,
        kind: str(raw["kind"]),
        amount: num(raw["amount"]),
        description: str(raw["description"]),
        orderId: stringOrNull(raw["order_id"]),
        createdAt: str(raw["created_at"]),
        ...customerOf(userId),
      };
    });

    const tickets: AdminTicketRow[] = rowsOf(ticketsRes.data).map((raw) => {
      const userId = str(raw["user_id"]);
      return {
        id: str(raw["id"]),
        userId,
        subject: str(raw["subject"]),
        message: str(raw["message"]),
        orderNo: raw["order_no"] == null ? null : num(raw["order_no"]),
        status: str(raw["status"]) || "open",
        createdAt: str(raw["created_at"]),
        updatedAt: str(raw["updated_at"]) || str(raw["created_at"]),
        adminReply: str(raw["admin_reply"]),
        ...customerOf(userId),
      };
    });

    const audit: AdminAuditRow[] = rowsOf(auditRes.data).map((raw) => ({
      id: str(raw["id"]),
      actorId: stringOrNull(raw["actor_id"]),
      actorEmail: str(raw["actor_email"]),
      action: str(raw["action"]),
      targetType: str(raw["target_type"]),
      targetId: str(raw["target_id"]),
      summary: str(raw["summary"]),
      details: parseAuditDetails(raw["details"]),
      createdAt: str(raw["created_at"]),
    }));

    const brandingRaw =
      brandingRes?.data && typeof brandingRes.data === "object"
        ? (brandingRes.data as Record<string, unknown>)
        : null;
    const branding: AdminBranding = brandingRaw
      ? {
          logoUrl: str(brandingRaw["logo_url"]),
          compactLogoUrl: str(brandingRaw["compact_logo_url"]),
          faviconUrl: str(brandingRaw["favicon_url"]),
          adminLogoUrl: str(brandingRaw["admin_logo_url"]),
          authArtworkUrl: str(brandingRaw["auth_artwork_url"]),
          updatedAt: stringOrNull(brandingRaw["updated_at"]),
        }
      : EMPTY_BRANDING;

    const refunds: AdminRefundRow[] = rowsOf(refundsRes?.data).map((raw) => {
      const userId = str(raw["user_id"]);
      const orderId = str(raw["order_id"]);
      const order = orderMap.get(orderId);
      return {
        id: str(raw["id"]),
        orderId,
        userId,
        amount: num(raw["amount"]),
        reason: str(raw["reason"]),
        adminId: stringOrNull(raw["admin_id"]),
        createdAt: str(raw["created_at"]),
        orderNo: order?.orderNo ?? null,
        ...customerOf(userId),
      };
    });

    const adjustments: AdminAdjustmentRow[] = rowsOf(adjustmentsRes?.data).map((raw) => {
      const userId = str(raw["user_id"]);
      return {
        id: str(raw["id"]),
        userId,
        adminId: stringOrNull(raw["admin_id"]),
        direction: str(raw["direction"]),
        amount: num(raw["amount"]),
        reason: str(raw["reason"]),
        reference: str(raw["reference"]),
        createdAt: str(raw["created_at"]),
        ...customerOf(userId),
      };
    });

    const suspensions: AdminSuspensionRow[] = rowsOf(suspensionsRes?.data).map((raw) => {
      const userId = str(raw["user_id"]);
      return {
        id: str(raw["id"]),
        userId,
        adminId: stringOrNull(raw["admin_id"]),
        action: str(raw["action"]),
        reason: str(raw["reason"]),
        suspendedUntil: stringOrNull(raw["suspended_until"]),
        createdAt: str(raw["created_at"]),
        ...customerOf(userId),
      };
    });

    return {
      fetchedAt: new Date().toISOString(),
      maintenance: normalizeMaintenanceState(maintenance),
      capabilities: capabilities ?? NO_ADMIN_CAPABILITIES,
      branding,
      users,
      orders,
      services: (Array.isArray(servicesRes.data) ? servicesRes.data : []) as AdminService[],
      deposits,
      transactions,
      tickets,
      audit,
      refunds,
      adjustments,
      suspensions,
    };
  });

export const updateServicePrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => updateServicePriceSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const res = await loose(context.supabase).rpc("admin_set_service_price", {
      _service_id: data.serviceId,
      _price: data.price,
      _available: data.available ?? null,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export const saveService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => saveServiceSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const capabilities = await readCapabilities(context);
    const artwork = data.artworkUrl ?? "";
    const brandLogo = data.brandLogoUrl ?? "";
    if (!capabilities.serviceArtwork && (artwork !== "" || brandLogo !== "")) {
      throw new Error(
        "Service artwork requires the administrator database upgrade (deploy/admin-upgrade.sql). No changes were made.",
      );
    }
    const db = loose(context.supabase);
    const common = {
      _id: data.id ?? null,
      _slug: data.slug,
      _name: data.name,
      _category: data.category,
      _brand: data.brand,
      _description: data.description,
      _duration_hours: data.durationHours ?? null,
      _delivery_time: data.deliveryTime,
      _price: data.price,
      _available: data.available,
      _requires_imei: data.requiresImei,
      _is_new: data.isNew,
      _is_pick: data.isPick ?? null,
      _rank: data.rank ?? null,
    };
    const res = capabilities.serviceArtwork
      ? await db.rpc("admin_save_service_v2", {
          ...common,
          _artwork_url: artwork,
          _brand_logo_url: brandLogo,
        })
      : await db.rpc("admin_save_service", common);
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export const archiveService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => serviceArchiveSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await requireCapability(context, "serviceArchive");
    const res = await loose(context.supabase).rpc("admin_archive_service", {
      _service_id: data.serviceId,
      _archive: data.archive,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export const deleteService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => deleteServiceSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await requireCapability(context, "serviceArchive");
    const res = await loose(context.supabase).rpc("admin_delete_service", {
      _service_id: data.serviceId,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => updateOrderStatusSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const res = await loose(context.supabase).rpc("admin_set_order_status", {
      _order_id: data.id,
      _status: data.status,
      _reply: data.reply,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export const updateTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => updateTicketSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const res = await loose(context.supabase).rpc("admin_update_ticket", {
      _id: data.id,
      _status: data.status,
      _reply: data.reply,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export const setAdminRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => setAdminRoleSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const res = await loose(context.supabase).rpc("admin_set_role", {
      _user_id: data.userId,
      _role: "admin",
      _grant: data.grant,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export const setMaintenanceMode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => maintenanceSchema.parse(v))
  .handler(async ({ data, context }): Promise<MaintenanceState> => {
    await assertAdmin(context);
    const res = await loose(context.supabase).rpc("admin_set_maintenance", {
      _enabled: data.enabled,
      _message: data.message,
    });
    if (res.error) throw new Error(res.error.message);
    return normalizeMaintenanceState(res.data);
  });

export const updateCustomerProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => updateCustomerProfileSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await requireCapability(context, "profileEditing");
    const res = await loose(context.supabase).rpc("admin_update_customer_profile", {
      _user_id: data.userId,
      _display_name: data.displayName,
      _username: data.username,
      _phone: data.phone,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export const suspendCustomer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => suspendCustomerSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await requireCapability(context, "suspension");
    if (data.userId === context.userId) {
      throw new Error("You cannot suspend your own administrator account.");
    }
    const res = await loose(context.supabase).rpc("admin_set_customer_suspension", {
      _user_id: data.userId,
      _suspend: data.suspend,
      _until: data.suspend ? (data.until ?? null) : null,
      _reason: data.reason,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export const adjustWallet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => adjustWalletSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await requireCapability(context, "walletAdjustments");
    const res = await loose(context.supabase).rpc("admin_adjust_wallet", {
      _user_id: data.userId,
      _direction: data.direction,
      _amount: data.amount,
      _reason: data.reason,
      _reference: data.reference,
      _idempotency_key: data.idempotencyKey,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const, result: res.data };
  });

export const refundOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => refundOrderSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await requireCapability(context, "manualRefunds");
    const res = await loose(context.supabase).rpc("admin_refund_order", {
      _order_id: data.orderId,
      _amount: data.amount,
      _reason: data.reason,
      _idempotency_key: data.idempotencyKey,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const, result: res.data };
  });

export const updateBranding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => updateBrandingSchema.parse(v))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await requireCapability(context, "branding");
    const res = await loose(context.supabase).rpc("admin_update_branding", {
      _logo_url: data.logoUrl,
      _compact_logo_url: data.compactLogoUrl,
      _favicon_url: data.faviconUrl,
      _admin_logo_url: data.adminLogoUrl,
      _auth_artwork_url: data.authArtworkUrl,
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export { DEFAULT_PUBLIC_BRANDING };
export type { PublicBranding };
