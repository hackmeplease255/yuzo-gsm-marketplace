// FimiPay Merchant API v1 helpers. Server-only: never import this file in browser code.
import { createHmac, timingSafeEqual } from "node:crypto";

const FIMIPAY_BASE = "https://fimipay.com/api/v1";

function fimipaySecret(): string {
  return process.env["FIMIPAY_SECRET_KEY"] ?? process.env["FIMIPAY_API_KEY"] ?? "";
}

export function fimipayConfigured(): boolean {
  return Boolean(fimipaySecret() && process.env["SUPABASE_SERVICE_ROLE_KEY"]);
}

/** Accepts 07XXXXXXXX, 7XXXXXXXX, 255XXXXXXXXX and +255XXXXXXXXX. Returns 255XXXXXXXXX or null. */
export function normalizeTzPhone(raw: string): string | null {
  let digits = String(raw ?? "").replace(/[^\d]/g, "");
  if (digits.startsWith("00255")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 10) digits = `255${digits.slice(1)}`;
  else if ((digits.startsWith("6") || digits.startsWith("7")) && digits.length === 9) {
    digits = `255${digits}`;
  }
  return /^255[67]\d{8}$/.test(digits) ? digits : null;
}

export function asciiName(raw: string | null | undefined): string {
  const cleaned = String(raw ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[^\x20-\x7E]/g, "")
    .trim()
    .slice(0, 120);
  return cleaned || "TECHFIX Customer";
}

export type FimipayOrder = {
  order_id: string;
  payment_status: string;
  payment_gateway_url?: string;
  message?: string;
};

type FimipayResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; message: string };

async function fimipayPost<T>(path: string, body: Record<string, unknown>): Promise<FimipayResult<T>> {
  const key = fimipaySecret();
  if (!key) return { ok: false, status: 503, error: "not_configured", message: "Fimi Pay is not configured." };
  let res: Response;
  try {
    res = await fetch(`${FIMIPAY_BASE}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch (err) {
    console.error("[fimipay] network error", path, (err as Error).message);
    return {
      ok: false,
      status: 502,
      error: "network_error",
      message: "Could not reach Fimi Pay. Please try again.",
    };
  }
  let json: Record<string, unknown> = {};
  try {
    json = (await res.json()) as Record<string, unknown>;
  } catch {
    /* non-JSON body */
  }
  if (!res.ok || json["status"] === "error") {
    const error = String(json["error"] ?? `http_${res.status}`);
    const message = String(json["message"] ?? "Payment could not be started. Please try again.");
    console.error("[fimipay] request failed", path, res.status, error);
    return { ok: false, status: res.status, error, message };
  }
  return { ok: true, data: (json["data"] ?? json) as T };
}

export async function createFimipayOrder(input: {
  buyer_phone: string;
  amount: number;
  currency: "TZS";
  order_id: string;
  buyer_name: string;
  buyer_email?: string;
  payment_method: "mobile" | "card" | "bank";
  redirect_url?: string;
}): Promise<{ ok: true; data: FimipayOrder } | { ok: false; message: string; error: string }> {
  const body: Record<string, unknown> = { ...input };
  if (!input.buyer_email) delete body["buyer_email"];
  if (!input.redirect_url) delete body["redirect_url"];
  const r = await fimipayPost<FimipayOrder>("/payment/create_order", body);
  if (!r.ok) return { ok: false, message: r.message, error: r.error };
  return { ok: true, data: r.data };
}

export async function getFimipayOrderStatus(
  orderId: string,
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; notFound: boolean; message: string }
> {
  const r = await fimipayPost<Record<string, unknown>>("/payment/order_status", { order_id: orderId });
  if (r.ok) return { ok: true, data: r.data };
  return { ok: false, notFound: r.status === 404, message: r.message };
}

/** Verifies X-Fimipay-Signature = HMAC-SHA256(raw body, webhook secret). */
export function verifyFimipaySignature(rawBody: string, signatureHeader: string, secret: string): boolean {
  if (!secret || !signatureHeader) return false;
  const got = signatureHeader.trim().replace(/^sha256=/i, "").toLowerCase();
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  if (got.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(got, "utf8"), Buffer.from(expected, "utf8"));
  } catch {
    return false;
  }
}

function supabaseRestHeaders(extra?: Record<string, string>): Record<string, string> | null {
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  const url = process.env["SUPABASE_URL"] ?? "";
  if (!key || !url) return null;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: key,
    ...extra,
  };
  if (!key.startsWith("sb_secret_")) headers["Authorization"] = `Bearer ${key}`;
  return headers;
}

type DepositRow = {
  id: string;
  user_id: string;
  amount: number;
  method: string;
  status: "pending" | "approved" | "rejected";
};

async function getDeposit(id: string): Promise<DepositRow | null> {
  const headers = supabaseRestHeaders();
  const url = process.env["SUPABASE_URL"];
  if (!headers || !url) return null;
  const res = await fetch(
    `${url}/rest/v1/deposit_requests?id=eq.${encodeURIComponent(id)}&select=id,user_id,amount,method,status`,
    { headers, signal: AbortSignal.timeout(10000) },
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as DepositRow[];
  return rows[0] ?? null;
}

/** Credits the wallet through a service-role-only, row-locked database function. Idempotent. */
async function confirmDeposit(orderId: string, amount: number): Promise<boolean> {
  const headers = supabaseRestHeaders();
  const url = process.env["SUPABASE_URL"];
  if (!headers || !url) throw new Error("Missing Supabase service role settings");
  const res = await fetch(`${url}/rest/v1/rpc/confirm_fimipay_deposit`, {
    method: "POST",
    headers,
    body: JSON.stringify({ _order_id: orderId, _amount: amount }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`confirm_fimipay_deposit failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) === true;
}

export async function closeUnpaidDeposit(orderId: string): Promise<void> {
  await markDepositFailed(orderId);
}

async function markDepositFailed(orderId: string): Promise<void> {
  const headers = supabaseRestHeaders({ Prefer: "return=minimal" });
  const url = process.env["SUPABASE_URL"];
  if (!headers || !url) return;
  const res = await fetch(
    `${url}/rest/v1/deposit_requests?id=eq.${encodeURIComponent(orderId)}&status=eq.pending`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({ status: "rejected", reviewed_at: new Date().toISOString() }),
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!res.ok) console.error("[fimipay] markDepositFailed failed", res.status);
}

export type ReconcileResult = {
  providerStatus: string;
  depositStatus: "pending" | "approved" | "rejected";
  message?: string | undefined;
};

/**
 * Asks FimiPay for the real order status, checks amount + currency, then
 * credits the wallet exactly once. Safe to call repeatedly.
 */
export async function reconcileFimipayOrder(orderId: string): Promise<ReconcileResult> {
  const deposit = await getDeposit(orderId);
  if (!deposit) return { providerStatus: "NOT_FOUND", depositStatus: "pending" };
  if (deposit.status === "approved") {
    return { providerStatus: "COMPLETED", depositStatus: "approved" };
  }
  const status = await getFimipayOrderStatus(orderId);
  if (!status.ok) {
    if (status.notFound) return { providerStatus: "NOT_FOUND", depositStatus: deposit.status };
    return { providerStatus: "UNKNOWN", depositStatus: deposit.status, message: status.message };
  }
  const data = status.data;
  const providerStatus = String(data["payment_status"] ?? "").toUpperCase();
  const currency = String(data["currency"] ?? "TZS").toUpperCase();
  const paidAmount = Number(data["amount"] ?? 0);
  if ((providerStatus === "COMPLETED" || providerStatus === "SUCCESS") && currency === "TZS") {
    if (Math.round(paidAmount) === Math.round(Number(deposit.amount))) {
      const credited = await confirmDeposit(orderId, Number(deposit.amount));
      if (credited) return { providerStatus, depositStatus: "approved" };
      console.error("[fimipay] deposit amount mismatch or not found", orderId);
      return { providerStatus, depositStatus: deposit.status };
    }
    console.error("[fimipay] paid amount mismatch", orderId, paidAmount, deposit.amount);
    return { providerStatus, depositStatus: deposit.status };
  }
  if (providerStatus === "CANCELLED" || providerStatus === "FAILED" || providerStatus === "REJECTED") {
    await markDepositFailed(orderId);
    const reason = data["reason"] as { message?: string } | undefined;
    return { providerStatus, depositStatus: "rejected", message: reason?.message };
  }
  return { providerStatus: providerStatus || "PENDING", depositStatus: "pending" };
}

/** Webhook path for a paid notice: verify directly with FimiPay, then credit. */
export async function handleFimipayPaidNotice(orderId: string): Promise<void> {
  const result = await reconcileFimipayOrder(orderId);
  console.log("[fimipay] webhook reconcile", orderId, result.providerStatus, result.depositStatus);
}

/** Webhook path for failed/cancelled notices: verify before closing the request. */
export async function handleFimipayFailedNotice(orderId: string): Promise<void> {
  await reconcileFimipayOrder(orderId);
}
