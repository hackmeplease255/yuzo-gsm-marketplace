import { money } from "@/lib/marketplace";

/** Formats a whole TZS amount using the marketplace's shared formatter. */
export function formatTzs(amount: number) {
  return money(Number.isFinite(amount) ? amount : 0);
}

/** Formats an ISO timestamp consistently for wallet, deposit and order views. */
export function formatDateTime(value: string | number | Date | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** Formats a calendar date without time. */
export function formatDate(value: string | number | Date | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Short uppercase reference derived from a UUID (display only). */
export function formatReference(id: string | null | undefined, length = 8) {
  if (!id) return "—";
  return id.replace(/-/g, "").slice(0, length).toUpperCase();
}

export function formatSignedAmount(amount: number) {
  const value = Number.isFinite(amount) ? amount : 0;
  return `${value > 0 ? "+" : ""}${formatTzs(value)}`;
}

export function titleCaseKind(kind: string) {
  return kind
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}
