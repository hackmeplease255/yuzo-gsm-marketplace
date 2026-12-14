import type { Tables } from "@/integrations/supabase/types";
export type Service = Tables<"services">;
export type Order = Tables<"orders">;
export type Transaction = Tables<"wallet_transactions">;
export const brand = "TECHFIXUNLOCKER HUB";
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
  {
    id: "files",
    name: "File Services",
    description: "Firmware, software & device resources",
    icon: "FolderDown",
  },
] as const;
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
