import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAINTENANCE_BLOCKED_MESSAGE } from "@/lib/maintenance";

export const FIMIPAY_METHODS = [
  "M-Pesa",
  "Tigo Pesa (Mixx by Yas)",
  "Airtel Money",
  "HaloPesa",
  "Bank transfer",
  "Card",
] as const;
export type FimipayMethod = (typeof FIMIPAY_METHODS)[number];

const methodSchema = z.enum(FIMIPAY_METHODS);

function hostUrl(): string {
  return (process.env["PUBLIC_SITE_URL"] ?? "https://techfixunlockerhub.shimbawifi.xyz").replace(
    /\/$/,
    "",
  );
}

/** Starts a real FimiPay payment for a wallet top-up. The secret key stays on the server. */
export const startFimipayDeposit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z
      .object({
        amount: z.number().int().min(1000).max(10000000),
        phone: z.string().trim().min(9).max(20),
        method: methodSchema,
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const { readMaintenanceState } = await import("./admin.server");
    if ((await readMaintenanceState()).enabled) {
      throw new Error(MAINTENANCE_BLOCKED_MESSAGE);
    }
    const fp = await import("./fimipay.server");
    if (!fp.fimipayConfigured()) {
      throw new Error("Fimi Pay is not set up on this site yet. Please contact support.");
    }

    const hosted = data.method === "Bank transfer" || data.method === "Card";
    const email = String((context.claims as { email?: string } | undefined)?.email ?? "");
    let phone = "";
    if (!hosted) {
      const normalized = fp.normalizeTzPhone(data.phone);
      if (!normalized) {
        throw new Error(
          "Enter a valid Tanzania mobile number, for example 0712 345 678 or +255 712 345 678.",
        );
      }
      phone = normalized;
    } else {
      if (!email) {
        throw new Error("Your account needs an email address for card or bank payments.");
      }
      const normalized = fp.normalizeTzPhone(data.phone);
      phone = normalized ?? "255700000000";
    }

    const depositId = crypto.randomUUID();
    const inserted = await context.supabase
      .from("deposit_requests")
      .insert({
        id: depositId,
        amount: data.amount,
        method: data.method,
        reference: depositId,
      })
      .select("id")
      .single();
    if (inserted.error) throw new Error(inserted.error.message);

    const profile = await context.supabase
      .from("profiles")
      .select("display_name")
      .eq("id", context.userId)
      .maybeSingle();
    const buyerName = fp.asciiName(profile.data?.display_name);

    const order = await fp.createFimipayOrder({
      buyer_phone: phone,
      amount: data.amount,
      currency: "TZS",
      order_id: depositId,
      buyer_name: buyerName,
      ...(hosted ? { buyer_email: email } : {}),
      payment_method: hosted ? (data.method === "Card" ? "card" : "bank") : "mobile",
      ...(hosted ? { redirect_url: `${hostUrl()}/wallet?deposit=${depositId}` } : {}),
    });

    if (!order.ok) {
      // No payment started: close the request so it does not sit as pending.
      await fp.closeUnpaidDeposit(depositId).catch(() => undefined);
      throw new Error(order.message || "Fimi Pay refused the payment. Please try again.");
    }

    return {
      depositId,
      phone,
      providerStatus: String(order.data.payment_status ?? "PENDING").toUpperCase(),
      gatewayUrl: order.data.payment_gateway_url ?? "",
    };
  });

/** Checks one of the signed-in customer's deposits with FimiPay and credits it when paid. */
export const checkFimipayDeposit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.object({ id: z.string().uuid() }).parse(v))
  .handler(async ({ data, context }) => {
    const own = await context.supabase
      .from("deposit_requests")
      .select("id,status,method,created_at")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (own.error) throw new Error(own.error.message);
    if (!own.data) throw new Error("Deposit not found");
    if (own.data.status === "approved") {
      return { depositStatus: "approved" as const, providerStatus: "COMPLETED", message: "" };
    }
    const known = (FIMIPAY_METHODS as readonly string[]).includes(own.data.method);
    if (!known) {
      return {
        depositStatus: own.data.status as "pending" | "rejected",
        providerStatus: "UNKNOWN",
        message: "",
      };
    }
    const fp = await import("./fimipay.server");
    if (!fp.fimipayConfigured()) {
      return {
        depositStatus: own.data.status as "pending" | "rejected",
        providerStatus: "NOT_CONFIGURED",
        message: "",
      };
    }
    const result = await fp.reconcileFimipayOrder(data.id);
    return {
      depositStatus: result.depositStatus,
      providerStatus: result.providerStatus,
      message: result.message ?? "",
    };
  });
