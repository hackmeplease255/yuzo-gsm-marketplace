import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Service } from "@/lib/marketplace";
import { normalizeMaintenanceState, type MaintenanceState } from "@/lib/maintenance";

/** The generated Database types predate the admin console additions. */
function loose(client: unknown): SupabaseClient {
  return client as SupabaseClient;
}

type AuthContext = { supabase: unknown; userId: string };

async function assertAdmin(context: AuthContext) {
  const role = await loose(context.supabase).rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (role.error || role.data !== true) throw new Error("Administrator access required");
}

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
  users: AdminUserRow[];
  orders: AdminOrderRow[];
  services: Service[];
  deposits: AdminDepositRow[];
  transactions: AdminTransactionRow[];
  tickets: AdminTicketRow[];
  audit: AdminAuditRow[];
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

function rowsOf(payload: unknown): Record<string, unknown>[] {
  return Array.isArray(payload)
    ? payload.filter((row): row is Record<string, unknown> => !!row && typeof row === "object")
    : [];
}

/** Everything the administrator dashboard needs, read under admin RLS. */
export const getAdminDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminDashboardData> => {
    await assertAdmin(context);
    const db = loose(context.supabase);

    const [usersRes, ordersRes, servicesRes, depositsRes, txRes, ticketsRes, auditRes] =
      await Promise.all([
        db.rpc("admin_list_users"),
        db.from("orders").select("*").order("created_at", { ascending: false }).limit(1000),
        db.from("services").select("*").order("created_at").order("name"),
        db
          .from("deposit_requests")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(1000),
        db
          .from("wallet_transactions")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(1000),
        db
          .from("support_tickets")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(1000),
        db.from("admin_audit_log").select("*").order("created_at", { ascending: false }).limit(150),
      ]);

    for (const [label, res] of [
      ["accounts", usersRes],
      ["orders", ordersRes],
      ["services", servicesRes],
      ["deposits", depositsRes],
      ["transactions", txRes],
      ["support tickets", ticketsRes],
      ["audit log", auditRes],
    ] as const) {
      if (res.error) throw new Error(`Unable to load ${label}: ${res.error.message}`);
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

    return {
      fetchedAt: new Date().toISOString(),
      maintenance: normalizeMaintenanceState(maintenance),
      users,
      orders,
      services: (Array.isArray(servicesRes.data) ? servicesRes.data : []) as Service[],
      deposits,
      transactions,
      tickets,
      audit,
    };
  });

const priceSchema = z.number().int().min(1).max(1_000_000_000);

export const updateServicePrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z
      .object({
        serviceId: z.string().uuid(),
        price: priceSchema,
        available: z.boolean().optional(),
      })
      .parse(v),
  )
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

const nullableInt = (min: number, max: number) =>
  z
    .union([z.number().int().min(min).max(max), z.null()])
    .optional()
    .transform((value) => (value === undefined ? null : value));

export const saveService = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z
      .object({
        id: z.string().uuid().nullable().optional(),
        slug: z
          .string()
          .trim()
          .min(2)
          .max(80)
          .regex(
            /^[a-z0-9]+(-[a-z0-9]+)*$/,
            "Slug must use lowercase letters, numbers and hyphens",
          ),
        name: z.string().trim().min(2).max(160),
        category: z.enum(["imei", "licenses", "rental", "files"]),
        brand: z.string().trim().min(1).max(60),
        description: z.string().max(2000).default(""),
        durationHours: nullableInt(1, 10000),
        deliveryTime: z.string().trim().min(1).max(40),
        price: priceSchema,
        available: z.boolean().default(true),
        requiresImei: z.boolean().default(false),
        isNew: z.boolean().default(false),
        isPick: z.union([z.enum(["unlocktool", "chimera", "rental"]), z.null()]).default(null),
        rank: nullableInt(1, 9999),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const res = await loose(context.supabase).rpc("admin_save_service", {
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
    });
    if (res.error) throw new Error(res.error.message);
    return { ok: true as const };
  });

export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum(["pending", "processing", "success", "rejected", "cancelled"]),
        reply: z.string().max(500).default(""),
      })
      .parse(v),
  )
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
  .inputValidator((v) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum(["open", "in_progress", "resolved"]),
        reply: z.string().max(3000).default(""),
      })
      .parse(v),
  )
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
  .inputValidator((v) =>
    z
      .object({
        userId: z.string().uuid(),
        grant: z.boolean(),
      })
      .parse(v),
  )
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
  .inputValidator((v) =>
    z
      .object({
        enabled: z.boolean(),
        message: z.string().max(500).default(""),
      })
      .parse(v),
  )
  .handler(async ({ data, context }): Promise<MaintenanceState> => {
    await assertAdmin(context);
    const res = await loose(context.supabase).rpc("admin_set_maintenance", {
      _enabled: data.enabled,
      _message: data.message,
    });
    if (res.error) throw new Error(res.error.message);
    return normalizeMaintenanceState(res.data);
  });
