import type { Order } from "@/lib/marketplace";

export type OrderFilterId =
  "all" | "pending" | "processing" | "success" | "rejected" | "cancelled" | "refunded" | "claim";

export const ORDER_FILTERS: { id: OrderFilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "processing", label: "Processing" },
  { id: "success", label: "Completed" },
  { id: "rejected", label: "Rejected" },
  { id: "cancelled", label: "Cancelled" },
  { id: "refunded", label: "Refunded" },
  { id: "claim", label: "Under claim" },
];

export type OrderListFilters = {
  filter: OrderFilterId;
  query: string;
};

export const EMPTY_ORDER_FILTERS: OrderListFilters = {
  filter: "all",
  query: "",
};

/** True when the order matches the selected status tab. */
export function matchesOrderFilter(order: Pick<Order, "status">, filter: OrderFilterId): boolean {
  return filter === "all" || order.status === filter;
}

/**
 * Searches the fields customers actually see on an order: reference, service,
 * category, submitted IMEI/serial and notes, plus the formatted amount/date.
 */
export function matchesOrderSearch(order: Order, query: string): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const created = new Date(order.created_at);
  const haystack = [
    order.order_no,
    `#${order.order_no}`,
    order.service_name,
    order.category,
    order.status,
    order.imei ?? "",
    order.note ?? "",
    order.admin_reply ?? "",
    String(order.amount),
    Number.isFinite(created.getTime()) ? created.toLocaleDateString("en-GB") : "",
  ]
    .join(" ")
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

/** Filters, searches and sorts orders newest first. */
export function filterOrders(orders: readonly Order[], filters: OrderListFilters): Order[] {
  return orders
    .filter(
      (order) =>
        matchesOrderFilter(order, filters.filter) && matchesOrderSearch(order, filters.query),
    )
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

/** Counts orders per status tab for the filter pill badges. */
export function countOrdersByFilter(orders: readonly Order[]): Record<OrderFilterId, number> {
  const counts: Record<OrderFilterId, number> = {
    all: orders.length,
    pending: 0,
    processing: 0,
    success: 0,
    rejected: 0,
    cancelled: 0,
    refunded: 0,
    claim: 0,
  };
  for (const order of orders) {
    if (order.status in counts && order.status !== "all") {
      counts[order.status as Exclude<OrderFilterId, "all">] += 1;
    }
  }
  return counts;
}

export type OrderHistoryEntry = {
  status: string;
  label: string;
  at: string;
};

/**
 * Normalises the JSON `history` column (array of {status, at, label}) into
 * chronological timeline entries, ignoring malformed rows.
 */
export function parseOrderHistory(history: unknown): OrderHistoryEntry[] {
  if (!Array.isArray(history)) return [];
  const entries: OrderHistoryEntry[] = [];
  for (const item of history) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const record = item as Record<string, unknown>;
    const at = typeof record["at"] === "string" ? record["at"] : "";
    const status = typeof record["status"] === "string" ? record["status"] : "";
    const label =
      typeof record["label"] === "string" && record["label"].trim()
        ? record["label"].trim()
        : status || "Status updated";
    if (!at && !status && !label) continue;
    entries.push({ status, label, at });
  }
  return entries
    .map((entry, index) => ({ entry, index, time: Date.parse(entry.at) }))
    .sort((a, b) => {
      const aValid = Number.isFinite(a.time);
      const bValid = Number.isFinite(b.time);
      if (aValid && bValid && a.time !== b.time) return a.time - b.time;
      return a.index - b.index;
    })
    .map(({ entry }) => entry);
}

/**
 * Masks sensitive submitted values (IMEI, serial, account details) while
 * keeping the last four characters visible so customers can recognise them.
 */
export function maskSecureValue(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "—";
  if (trimmed.length <= 4) return "•".repeat(trimmed.length);
  const visible = trimmed.slice(-4);
  const hiddenCount = trimmed.length - visible.length;
  const dots = "•".repeat(Math.min(hiddenCount, 10));
  const ellipsis = hiddenCount > 10 ? "…" : "";
  return `${dots}${ellipsis}${visible}`;
}
