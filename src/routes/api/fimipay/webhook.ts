import { createFileRoute } from "@tanstack/react-router";

const ORDER_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * FimiPay webhook. Verifies X-Fimipay-Signature on the raw body, replies fast,
 * then checks order_status with FimiPay before touching the wallet.
 */
export const Route = createFileRoute("/api/fimipay/webhook")({
  server: {
    handlers: {
      GET: async () => Response.json({ ok: true, endpoint: "fimipay-webhook" }),
      POST: async ({ request }) => {
        const secret = process.env["FIMIPAY_WEBHOOK_SECRET"] ?? "";
        if (!secret) return new Response("Webhook not configured", { status: 503 });

        const rawBody = await request.text();
        const signature = request.headers.get("x-fimipay-signature") ?? "";
        const fp = await import("@/lib/fimipay.server");
        if (!fp.verifyFimipaySignature(rawBody, signature, secret)) {
          return new Response("Invalid signature", { status: 401 });
        }

        let payload: Record<string, unknown>;
        try {
          payload = JSON.parse(rawBody) as Record<string, unknown>;
        } catch {
          return new Response("Bad JSON", { status: 400 });
        }

        const orderId = String(payload["order_id"] ?? "");
        const event = String(payload["event"] ?? "");
        const status = String(payload["payment_status"] ?? payload["status"] ?? "").toUpperCase();
        const paid =
          event === "payment.success" || status === "COMPLETED" || status === "SUCCESS";
        const failed =
          event === "payment.failed" ||
          event === "payment.cancelled" ||
          status === "CANCELLED" ||
          status === "FAILED" ||
          status === "USERCANCELLED" ||
          status === "REJECTED";

        if (ORDER_ID_PATTERN.test(orderId) && (paid || failed)) {
          // Do slow network work after answering FimiPay (its timeout is short).
          const task = paid
            ? fp.handleFimipayPaidNotice(orderId)
            : fp.handleFimipayFailedNotice(orderId);
          void task.catch((err) => console.error("[fimipay] webhook processing failed", err));
        }

        return Response.json({ ok: true });
      },
    },
  },
});
