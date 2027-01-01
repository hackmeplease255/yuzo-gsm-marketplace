import type { Tables } from "@/integrations/supabase/types";
export type Service = Tables<"services"> & {
  /** Added by deploy/admin-upgrade.sql; optional until the upgrade is applied. */
  artwork_url?: string | null;
  brand_logo_url?: string | null;
  archived_at?: string | null;
};
export type Order = Tables<"orders">;
export type Transaction = Tables<"wallet_transactions">;
export const brand = "TECHFIX UNLOCKER HUB";
export const whatsapp = "255772940535";
export const categories = [
  {
    id: "imei",
    name: "IMEI / SN Service",
    description: "Unlocking by IMEI & serial number",
    icon: "Smartphone",
  },
  {
    id: "licenses",
    name: "Licenses & Credits",
    description: "Licenses, credits & activations",
    icon: "KeyRound",
  },
  {
    id: "rental",
    name: "Tool Rental",
    description: "Powerful tools. Only when you need them.",
    icon: "Layers",
  },
] as const;
// Labels for catalogue items whose category is not offered as a top-level option.
const categoryLabels: Record<string, string> = {
  files: "File Services",
};
export function categoryLabel(id: string | null | undefined) {
  if (!id) return undefined;
  return categories.find((category) => category.id === id)?.name ?? categoryLabels[id];
}
export function money(value: number, currency = "TZS") {
  return (
    new Intl.NumberFormat("en-TZ", { maximumFractionDigits: currency === "TZS" ? 0 : 2 }).format(
      currency === "USD" ? value / 2600 : value,
    ) +
    " " +
    currency
  );
}
export function countdown(expires: string, now = Date.now()) {
  const s = Math.max(0, Math.floor((new Date(expires).getTime() - now) / 1000));
  return s === 0
    ? "Rental ended"
    : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m ${s % 60}s remaining`;
}
export function head(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | ${brand}` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | ${brand}` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
/**
 * A service is verified when it carries a configured marketplace rank.
 * This is the same rule the hero deck uses for its verified check.
 */
export function isVerifiedService(service: Pick<Service, "rank">) {
  return (service.rank ?? 0) > 0;
}

/** NEW badge freshness window in days. */
export const NEW_SERVICE_DAYS = 30;

/**
 * NEW is shown only for services an administrator marked as new AND that were
 * created inside the freshness window. This keeps the badge on genuinely recent
 * products instead of marking the whole catalogue as new.
 */
export function isFreshService(service: Pick<Service, "is_new" | "created_at">, now = Date.now()) {
  if (!service.is_new) return false;
  const created = Date.parse(service.created_at);
  if (Number.isNaN(created)) return true;
  return now - created <= NEW_SERVICE_DAYS * 24 * 60 * 60 * 1000;
}

export function statusLabel(status: string) {
  return (
    (
      {
        pending: "Waiting",
        processing: "In progress",
        success: "Success",
        claim: "Under claim",
        refunded: "Refunded",
        rejected: "Rejected",
        cancelled: "Cancelled",
      } as Record<string, string>
    )[status] ?? status
  );
}
