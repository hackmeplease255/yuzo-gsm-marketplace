import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (h.get("Authorization") === `Bearer ${key}` && key.startsWith("sb_"))
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}
function serviceClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (h.get("Authorization") === "Bearer " + key && key.startsWith("sb_"))
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const getServices = createServerFn({ method: "GET" }).handler(async () => {
  const db = publicClient();
  const { data, error } = await db.from("services").select("*").order("created_at").order("name");
  if (error) throw new Error(error.message);
  // Archived services are hidden from the public storefront without touching
  // historical orders. The column exists after deploy/admin-upgrade.sql.
  return (data ?? []).filter(
    (service) => !(service as { archived_at?: string | null }).archived_at,
  );
});
/**
 * Real order counts per service, used to rank "Most ordered services".
 * When order rows are not readable (or there are none yet), the homepage falls
 * back to the administrator-configured ranking order.
 */
export const getOrderStats = createServerFn({ method: "GET" }).handler(async () => {
  try {
    // Service-role read is limited to aggregate counts; no customer order rows are exposed.
    const db = serviceClient() ?? publicClient();
    const { data, error } = await db.from("orders").select("service_id, status").limit(10000);
    if (error || !data) return {} as Record<string, number>;
    const counts: Record<string, number> = {};
    for (const row of data) {
      if (!row.service_id) continue;
      if (row.status === "cancelled" || row.status === "rejected") continue;
      counts[row.service_id] = (counts[row.service_id] ?? 0) + 1;
    }
    return counts;
  } catch {
    return {} as Record<string, number>;
  }
});
export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const uid = context.userId;
    const [profile, wallet, orders, transactions, deposits, tickets, roles] = await Promise.all([
      db.from("profiles").select("*").eq("id", uid).single(),
      db.from("wallets").select("*").eq("user_id", uid).single(),
      db
        .from("orders")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(500),
      db
        .from("wallet_transactions")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(500),
      db
        .from("deposit_requests")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false }),
      db
        .from("support_tickets")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false }),
      db.rpc("has_role", { _user_id: uid, _role: "admin" }),
    ]);
    for (const r of [profile, wallet, orders, transactions, deposits, tickets, roles])
      if (r.error) throw new Error(r.error.message);
    const referralStats = await db
      .from("referral_stats")
      .select("invited")
      .eq("user_id", uid)
      .maybeSingle();
    return {
      profile: profile.data,
      wallet: wallet.data,
      orders: orders.data ?? [],
      transactions: transactions.data ?? [],
      deposits: deposits.data ?? [],
      tickets: tickets.data ?? [],
      referralInvited: referralStats.data?.invited ?? 0,
      isAdmin: roles.data === true,
    };
  });
export const placeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z
      .object({
        serviceId: z.string().uuid(),
        imei: z.string().max(40).default(""),
        note: z.string().max(500).default(""),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("place_order", {
      _service_id: data.serviceId,
      _imei: data.imei,
      _note: data.note,
    });
    if (r.error) throw new Error(r.error.message);
    return r.data;
  });
export const claimOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z.object({ id: z.string().uuid(), reason: z.string().min(5).max(500) }).parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("claim_order", {
      _order_id: data.id,
      _reason: data.reason,
    });
    if (r.error) throw new Error(r.error.message);
    return true;
  });
export const getAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!role.data) throw new Error("Administrator access required");
    const [orders, deposits, tickets] = await Promise.all([
      context.supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      context.supabase
        .from("deposit_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      context.supabase
        .from("support_tickets")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);
    for (const r of [orders, deposits, tickets]) if (r.error) throw new Error(r.error.message);
    return {
      orders: orders.data ?? [],
      deposits: deposits.data ?? [],
      tickets: tickets.data ?? [],
    };
  });
export const reviewDeposit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.object({ id: z.string().uuid(), approve: z.boolean() }).parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("admin_review_deposit", {
      _id: data.id,
      _approve: data.approve,
    });
    if (r.error) throw new Error(r.error.message);
    return true;
  });
export const updateOrder = createServerFn({ method: "POST" })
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
    const r = await context.supabase.rpc("admin_set_order_status", {
      _order_id: data.id,
      _status: data.status,
      _reply: data.reply,
    });
    if (r.error) throw new Error(r.error.message);
    return true;
  });
