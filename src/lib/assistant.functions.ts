import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { money, statusLabel, countdown, whatsapp } from "@/lib/marketplace";

type Reply = { reply: string; suggestions: string[]; mode?: "ai" | "guide" };
type Turn = { from: "user" | "assistant"; text: string };

const AI_ENDPOINT = "https://ai.gateway.lovable.dev/v1/chat/completions";
const AI_MODEL = "google/gemini-2.5-flash";

const defaultSuggestions = [
  "Where is my last order?",
  "Check my balance",
  "How much is UnlockTool?",
  "Talk to support",
];

function systemPrompt(facts: string) {
  return [
    "You are the support assistant for TECHFIX UNLOCKER HUB, a GSM unlock, license and rental marketplace in Tanzania.",
    "Use only the account facts below. Never invent an order, a price, a balance or a payment result.",
    "Answer in 2 to 5 short sentences. Put prices in TZS. Mirror the language the user writes in.",
    "You cannot change anything: for payments, refunds, activation and account changes, tell the user to use the page or WhatsApp support.",
    "Never promise a refund or an activation time that is not in the facts.",
    "",
    "Account facts:",
    facts,
  ].join("\n");
}

function compactFacts(input: {
  name: string;
  balance: number;
  locked: number;
  orders: {
    order_no: number;
    service_name: string;
    status: string;
    amount: number;
    expires_at: string | null;
  }[];
  catalogue: {
    name: string;
    brand: string;
    category: string;
    price: number;
    delivery_time: string;
    available: boolean;
  }[];
  deposits: { amount: number; status: string }[];
}) {
  const lines = [
    `Display name: ${input.name}`,
    `Wallet: available ${money(input.balance)}, locked ${money(input.locked)}.`,
    "Services:",
    ...input.catalogue
      .slice(0, 40)
      .map(
        (service) =>
          `- ${service.name} (${service.brand}, ${service.category}) ${money(service.price)}, ${service.delivery_time}, ${service.available ? "available" : "unavailable"}`,
      ),
    "Recent orders:",
    ...(input.orders.length
      ? input.orders.map(
          (order) =>
            `- #${order.order_no} ${order.service_name} | ${order.status} | ${money(order.amount)}${order.expires_at ? ` | ends ${countdown(order.expires_at)}` : ""}`,
        )
      : ["- none"]),
    "Recent top-ups:",
    ...(input.deposits.length
      ? input.deposits.map(
          (deposit) => `- ${money(deposit.amount)} | ${deposit.status.replaceAll("_", " ")}`,
        )
      : ["- none"]),
    `Support WhatsApp: +${whatsapp}.`,
  ];
  return lines.join("\n");
}

async function askModel(key: string, facts: string, history: Turn[], message: string) {
  try {
    const response = await fetch(AI_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Lovable-API-Key": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: AI_MODEL,
        max_tokens: 400,
        temperature: 0.3,
        messages: [
          { role: "system", content: systemPrompt(facts) },
          ...history.slice(-8).map((turn) => ({
            role: turn.from === "user" ? "user" : "assistant",
            content: turn.text.slice(0, 800),
          })),
          { role: "user", content: message },
        ],
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text ? text : null;
  } catch {
    return null;
  }
}

export const askAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((value) =>
    z
      .object({
        message: z.string().trim().min(1).max(400),
        history: z
          .array(
            z.object({
              from: z.enum(["user", "assistant"]),
              text: z.string().trim().min(1).max(800),
            }),
          )
          .max(12)
          .optional(),
      })
      .parse(value),
  )
  .handler(async ({ data, context }): Promise<Reply> => {
    const db = context.supabase;
    const uid = context.userId;
    const [profile, wallet, orders, services, deposits] = await Promise.all([
      db.from("profiles").select("*").eq("id", uid).maybeSingle(),
      db.from("wallets").select("*").eq("user_id", uid).maybeSingle(),
      db
        .from("orders")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(20),
      db.from("services").select("*").order("price"),
      db
        .from("deposit_requests")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(3),
    ]);
    const list = orders.data ?? [];
    const catalogue = services.data ?? [];
    const name = profile.data?.display_name?.split(" ")[0] ?? "there";

    const key = process.env["LOVABLE_API_KEY"];
    if (key) {
      const facts = compactFacts({
        name: name === "there" ? "not set" : name,
        balance: wallet.data?.available ?? 0,
        locked: wallet.data?.locked ?? 0,
        orders: list.map((order) => ({
          order_no: order.order_no,
          service_name: order.service_name,
          status: statusLabel(order.status),
          amount: order.amount,
          expires_at: order.expires_at,
        })),
        catalogue: catalogue.map((service) => ({
          name: service.name,
          brand: service.brand,
          category: service.category,
          price: service.price,
          delivery_time: service.delivery_time,
          available: service.available,
        })),
        deposits: (deposits.data ?? []).map((deposit) => ({
          amount: deposit.amount,
          status: deposit.status,
        })),
      });
      const answer = await askModel(key, facts, data.history ?? [], data.message);
      if (answer) {
        return { reply: answer, suggestions: defaultSuggestions, mode: "ai" };
      }
    }

    const text = data.message.toLowerCase();
    const words = text.split(/[^a-z0-9]+/).filter((word) => word.length > 2);

    const orderNumber = text.match(/\b(\d{3,})\b/)?.[1];
    if (orderNumber) {
      const order = list.find((item) => String(item.order_no).includes(orderNumber));
      if (order) {
        const extra = order.expires_at ? `\n${countdown(order.expires_at)}.` : "";
        return {
          reply: `Order #${order.order_no} · ${order.service_name}\nStatus: ${statusLabel(order.status)}. Amount: ${money(order.amount)}.${extra}`,
          suggestions: ["Open my orders", "Check my balance", "Talk to support"],
        };
      }
    }

    if (/(balance|wallet|top.?up|deposit|money|fund)/.test(text)) {
      const deposit = deposits.data?.[0];
      const depositLine = deposit
        ? `\nLast top-up: ${money(deposit.amount)} · ${deposit.status.replaceAll("_", " ")}.`
        : "\nYou have no top-up requests yet.";
      return {
        reply: `Your available balance is ${money(wallet.data?.available ?? 0)}.\nLocked: ${money(wallet.data?.locked ?? 0)} (reserved for open orders).${depositLine}\nTo add funds, open Add balance and send the receipt reference.`,
        suggestions: ["Add balance", "Where is my last order?", "Talk to support"],
      };
    }

    if (/(rent|expire|timer|countdown|remaining)/.test(text)) {
      const active = list.filter(
        (order) => order.expires_at && new Date(order.expires_at).getTime() > Date.now(),
      );
      if (active.length === 0) {
        return {
          reply:
            "You have no active rentals now. Open GSM Tool Rentals to start one. Access begins when our team activates the order.",
          suggestions: ["Show rentals", "Check my balance", "Talk to support"],
        };
      }
      return {
        reply: `Active rentals:\n${active
          .slice(0, 4)
          .map((order) => `• ${order.service_name}\n  ${countdown(order.expires_at!)}`)
          .join("\n")}`,
        suggestions: ["Open my orders", "Talk to support", "Show rentals"],
      };
    }

    if (/(refund|claim|problem|issue|wrong|failed)/.test(text)) {
      const claimable = list.find((order) => ["success", "processing"].includes(order.status));
      return {
        reply: claimable
          ? `You can open a claim on order #${claimable.order_no} (${claimable.service_name}). Go to My orders, open the order and select Open a claim. Our team will reply on the order.`
          : "You can open a claim from My orders. Choose an order and select Open a claim. If an order is rejected, the amount returns to your wallet.",
        suggestions: ["Open my orders", "Talk to support"],
      };
    }

    if (/(human|agent|whatsapp|support|help me|call)/.test(text)) {
      return {
        reply: `Our team is on WhatsApp at +${whatsapp}.\nYou can also send a support ticket from the Support page. We reply in the order of arrival.`,
        suggestions: ["Where is my last order?", "Check my balance"],
      };
    }

    if (/(hello|hi|hey|start|help|menu)/.test(text) && !/(price|cost)/.test(text)) {
      return {
        reply: `Hello ${name}. I can see your orders and top-ups, and I know all our services. How can I help?\nYou can ask about an order number, your balance, a rental, or a service price.`,
        suggestions: defaultSuggestions,
      };
    }

    if (/(price|cost|how much|charge)/.test(text) || words.length > 0) {
      const matches = catalogue.filter((service) => {
        const hay = `${service.brand} ${service.name} ${service.category}`.toLowerCase();
        return words.some((word) => hay.includes(word));
      });
      if (matches.length > 0) {
        return {
          reply: `I found ${matches.length} matching service${matches.length === 1 ? "" : "s"}:\n${matches
            .slice(0, 4)
            .map(
              (service) =>
                `• ${service.name}\n  ${money(service.price)} · ${service.delivery_time}`,
            )
            .join("\n")}\nPrices are in TZS.`,
          suggestions: ["Open services", "Check my balance", "Talk to support"],
        };
      }
    }

    const last = list[0];
    if (last) {
      return {
        reply: `Your last order is #${last.order_no} · ${last.service_name}.\nStatus: ${statusLabel(last.status)}. Amount: ${money(last.amount)}.\n\nAsk me about an order number, your balance, a rental or a service.`,
        suggestions: defaultSuggestions,
      };
    }

    return {
      reply: `I can see your orders and top-ups, and I know all our services.\nYou have no orders yet. Browse the catalogue to find a tool, a license or a rental.`,
      suggestions: ["Show me services", "Check my balance", "Talk to support"],
    };
  });
