import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Service } from "@/lib/marketplace";
import type {
  ActivityCountry,
  ActivityKind,
  ActivityServiceRef,
  MarketplaceActivityItem,
} from "../activity-notification.types";

const RECENT_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_ACTIVITY_ITEMS = 6;

// Only countries with a bundled flag are mapped. A country is returned only
// when the profile stores an international phone prefix for it.
const COUNTRIES_BY_DIAL: Array<{ dial: string; code: string; name: string }> = [
  { dial: "255", code: "tz", name: "Tanzania" },
  { dial: "254", code: "ke", name: "Kenya" },
  { dial: "256", code: "ug", name: "Uganda" },
  { dial: "250", code: "rw", name: "Rwanda" },
  { dial: "257", code: "bi", name: "Burundi" },
  { dial: "260", code: "zm", name: "Zambia" },
  { dial: "265", code: "mw", name: "Malawi" },
  { dial: "258", code: "mz", name: "Mozambique" },
  { dial: "243", code: "cd", name: "DR Congo" },
  { dial: "263", code: "zw", name: "Zimbabwe" },
  { dial: "234", code: "ng", name: "Nigeria" },
  { dial: "233", code: "gh", name: "Ghana" },
];

function supabaseFetch(apiKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    if (apiKey.startsWith("sb_") && headers.get("Authorization") === `Bearer ${apiKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", apiKey);
    return fetch(input, { ...init, headers });
  };
}

function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: supabaseFetch(key) },
  });
}

function serviceClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: supabaseFetch(key) },
  });
}

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  const printable = Array.from(value)
    .map((char) => {
      const code = char.codePointAt(0) ?? 0;
      return code < 32 || code === 127 ? " " : char;
    })
    .join("");
  return printable.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function safeUrl(value: unknown): string | undefined {
  return typeof value === "string" && /^(https?:\/\/|\/)/i.test(value) ? value : undefined;
}

function validIsoDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

function countryFromPhone(phone: unknown): ActivityCountry | null {
  if (typeof phone !== "string") return null;
  const trimmed = phone.trim();
  if (!trimmed.startsWith("+")) return null;
  const digits = trimmed.replace(/\D/g, "");
  // Compare three-digit dial codes before shorter prefixes when present.
  const match = [...COUNTRIES_BY_DIAL]
    .sort((a, b) => b.dial.length - a.dial.length)
    .find((country) => digits.startsWith(country.dial));
  return match ? { code: match.code, name: match.name } : null;
}

/** Short, non-reversible-enough public key so raw record ids never reach the browser. */
function opaqueId(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function serviceRef(
  service: Service | undefined,
  fallbackName?: string | null,
): ActivityServiceRef | null {
  const name = cleanText(service?.name ?? fallbackName, 72);
  if (!name) return null;
  const brand = cleanText(service?.brand, 40) || name;
  const slug = cleanText(service?.slug, 120);
  return {
    name,
    brand,
    slug,
    artworkUrl: safeUrl(service?.artwork_url),
    brandLogoUrl: safeUrl(service?.brand_logo_url),
  };
}

function activityCopy(
  kind: ActivityKind,
  serviceName: string,
  country: ActivityCountry | null,
): { message: string; metaLabel: string } {
  const from = country ? ` from ${country.name}` : "";
  if (kind === "deposit") {
    return {
      message: `A customer${from} just topped up their account.`,
      metaLabel: "Account topped up",
    };
  }
  if (kind === "rental") {
    return {
      message: `A customer${from} just rented ${serviceName}.`,
      metaLabel: "Rental activated",
    };
  }
  if (kind === "activation") {
    return {
      message: `A customer${from} just activated ${serviceName}.`,
      metaLabel: "Tool activated",
    };
  }
  return {
    message: `A customer${from} just ordered ${serviceName}.`,
    metaLabel: "Order completed",
  };
}

/**
 * Reads only completed, privacy-safe activity.
 * - Approved deposits only (never pending, rejected or failed).
 * - Successful orders only (never pending, processing, rejected, cancelled or refunded).
 * - No names, emails, phones, account ids, amounts, payment references or IMEIs are returned.
 * Falls back to an empty list when server credentials are unavailable, so the UI
 * shows catalogue promotions instead of inventing activity.
 */
export const getRecentMarketplaceActivity = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const db = serviceClient() ?? publicClient();
    if (!db) return [] as MarketplaceActivityItem[];

    const [ordersResult, depositsResult] = await Promise.all([
      db
        .from("orders")
        .select("id, user_id, service_id, service_name, category, status, updated_at")
        .eq("status", "success")
        .order("updated_at", { ascending: false })
        .limit(8),
      db
        .from("deposit_requests")
        .select("id, user_id, status, reviewed_at")
        .eq("status", "approved")
        .not("reviewed_at", "is", null)
        .order("reviewed_at", { ascending: false })
        .limit(8),
    ]);

    const orders = ordersResult.error ? [] : (ordersResult.data ?? []);
    const deposits = depositsResult.error ? [] : (depositsResult.data ?? []);
    if (orders.length === 0 && deposits.length === 0) return [] as MarketplaceActivityItem[];

    const userIds = Array.from(
      new Set(
        [...orders.map((row) => row.user_id), ...deposits.map((row) => row.user_id)].filter(
          (value): value is string => Boolean(value),
        ),
      ),
    );
    const serviceIds = Array.from(
      new Set(
        orders.map((row) => row.service_id).filter((value): value is string => Boolean(value)),
      ),
    );

    const profilesResult = userIds.length
      ? await db.from("profiles").select("id, phone").in("id", userIds)
      : { data: [] as Array<{ id: string; phone: string | null }>, error: null };
    const servicesResult = serviceIds.length
      ? await db.from("services").select("*").in("id", serviceIds)
      : { data: [] as Service[], error: null };

    const countryByUser = new Map<string, ActivityCountry | null>();
    if (!profilesResult.error) {
      for (const profile of profilesResult.data ?? []) {
        countryByUser.set(profile.id, countryFromPhone(profile.phone));
      }
    }
    const serviceById = new Map<string, Service>();
    if (!servicesResult.error) {
      for (const service of servicesResult.data ?? []) {
        serviceById.set(service.id, service as Service);
      }
    }

    const cutoff = Date.now() - RECENT_WINDOW_MS;
    const items: MarketplaceActivityItem[] = [];

    for (const order of orders) {
      const occurredAt = validIsoDate(order.updated_at);
      if (!occurredAt || Date.parse(occurredAt) < cutoff) continue;
      const catalogueService = serviceById.get(order.service_id);
      const name = cleanText(order.service_name || catalogueService?.name, 64);
      if (!name) continue;
      const kind: ActivityKind =
        order.category === "rental"
          ? "rental"
          : order.category === "licenses"
            ? "activation"
            : "order";
      const country = countryByUser.get(order.user_id) ?? null;
      const copy = activityCopy(kind, name, country);
      items.push({
        id: `activity-order-${opaqueId(String(order.id))}`,
        source: "activity",
        kind,
        message: copy.message,
        metaLabel: copy.metaLabel,
        occurredAt,
        country,
        service: serviceRef(catalogueService, name),
      });
    }

    for (const deposit of deposits) {
      const occurredAt = validIsoDate(deposit.reviewed_at);
      if (!occurredAt || Date.parse(occurredAt) < cutoff) continue;
      const country = countryByUser.get(deposit.user_id) ?? null;
      const copy = activityCopy("deposit", "", country);
      items.push({
        id: `activity-deposit-${opaqueId(String(deposit.id))}`,
        source: "activity",
        kind: "deposit",
        message: copy.message,
        metaLabel: copy.metaLabel,
        occurredAt,
        country,
        service: null,
      });
    }

    return items
      .sort((a, b) => Date.parse(b.occurredAt ?? "") - Date.parse(a.occurredAt ?? ""))
      .slice(0, MAX_ACTIVITY_ITEMS);
  } catch {
    // Public storefront notifications must never break the homepage.
    return [] as MarketplaceActivityItem[];
  }
});

/**
 * Builds promotional cards from the live available catalogue. These cards never
 * claim that a customer bought, rented or topped up anything.
 */
export function buildPromotionNotifications(services: Service[]): MarketplaceActivityItem[] {
  const available = services
    .filter((service) => service.available && !service.archived_at)
    .sort(
      (a, b) =>
        (a.rank ?? 999) - (b.rank ?? 999) ||
        Date.parse(b.created_at) - Date.parse(a.created_at) ||
        a.name.localeCompare(b.name),
    );
  const out: MarketplaceActivityItem[] = [];
  const seenIds = new Set<string>();

  const push = (item: MarketplaceActivityItem) => {
    if (seenIds.has(item.id)) return;
    seenIds.add(item.id);
    out.push(item);
  };

  const rental = available.find((service) => service.category === "rental");
  if (rental) {
    const brand = cleanText(rental.brand, 36) || cleanText(rental.name, 36);
    push({
      id: `promo-rental-${rental.slug}`,
      source: "promotion",
      kind: "promotion",
      message: `Explore our ${brand} rental services.`,
      metaLabel: "Rental service",
      detail: "Available now",
      service: serviceRef(rental),
    });
  }

  const imeiServices = available.filter((service) => service.category === "imei");
  if (imeiServices.length > 0) {
    const first = imeiServices[0];
    push({
      id: "promo-imei-services",
      source: "promotion",
      kind: "promotion",
      message: "Need phone identification? Explore IMEI / SN services.",
      metaLabel: "Service update",
      detail: `${imeiServices.length} service${imeiServices.length === 1 ? "" : "s"} available`,
      service: serviceRef(first),
    });
  }

  const license = available.find((service) => service.category === "licenses");
  if (license) {
    push({
      id: "promo-licenses",
      source: "promotion",
      kind: "promotion",
      message: "Licenses and credits are available in our marketplace.",
      metaLabel: "Catalogue update",
      detail: "Licenses & credits",
      service: serviceRef(license),
    });
  }

  push({
    id: "promo-transparent-pricing",
    source: "promotion",
    kind: "promotion",
    message: "Professional GSM services with transparent TZS pricing.",
    metaLabel: "Marketplace update",
    detail: "Prices shown in TZS",
    service: null,
  });

  const latest = [...available].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || a.name.localeCompare(b.name),
  )[0];
  if (latest) {
    push({
      id: `promo-latest-${latest.slug}`,
      source: "promotion",
      kind: "promotion",
      message: "Explore our latest available GSM tools.",
      metaLabel: "Latest in the catalogue",
      detail: cleanText(latest.name, 42),
      service: serviceRef(latest),
    });
  }

  return out;
}

/** Alternates genuine activity with promotions, then appends any remainder. */
export function interleaveActivityNotifications(
  activity: MarketplaceActivityItem[],
  promotions: MarketplaceActivityItem[],
): MarketplaceActivityItem[] {
  const out: MarketplaceActivityItem[] = [];
  const seen = new Set<string>();
  const add = (item: MarketplaceActivityItem | undefined) => {
    if (!item || seen.has(item.id)) return;
    seen.add(item.id);
    out.push(item);
  };
  const total = Math.max(activity.length, promotions.length);
  for (let index = 0; index < total; index += 1) {
    add(activity[index]);
    add(promotions[index]);
  }
  return out;
}

export function formatActivityAge(occurredAt: string | undefined, now = Date.now()): string {
  if (!occurredAt) return "";
  const timestamp = Date.parse(occurredAt);
  if (!Number.isFinite(timestamp)) return "";
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds <= 5) return "just now";
  if (seconds < 45) return `${seconds} seconds ago`;
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
