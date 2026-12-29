import type { Service } from "@/lib/marketplace";
import {
  ALL_CATEGORIES,
  LICENSES_CATALOGUE_CATEGORY,
  type LicensesCategoryOption,
  type LicensesServiceFilters,
} from "./licenses-service.types";

/** Initial number of cards shown in the three-column grid (three full rows). */
export const LICENSES_PAGE_SIZE = 9;

/** Lowercase text with collapsed spaces, used for matching. */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Only rows from the existing IMEI / SN catalogue category are shown. */
export function isLicensesService(service: Pick<Service, "category">): boolean {
  return service.category === LICENSES_CATALOGUE_CATEGORY;
}

/**
 * Searchable text built only from real service fields. Every IMEI service
 * accepts an IMEI or serial number, so those words are included for all rows.
 */
export function searchTextFor(service: Service): string {
  return normalizeText(
    [
      service.name,
      service.brand,
      service.description,
      service.slug,
      service.category,
      service.delivery_time,
      service.requires_imei ? "imei sn serial number" : "",
    ].join(" "),
  );
}

/**
 * Every word in the query must appear in the service fields. This matches
 * names, models, brands, FRP, IMEI, serial number and description keywords.
 */
export function matchesQuery(service: Service, query: string): boolean {
  const needle = normalizeText(query);
  if (!needle) return true;
  const haystack = searchTextFor(service);
  return needle.split(" ").every((token) => haystack.includes(token));
}

/**
 * Category dropdown options. The IMEI catalogue rows carry the brand as their
 * grouping metadata, so each option is a real brand with its real service count.
 */
export function buildLicensesCategories(services: Service[]): LicensesCategoryOption[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const service of services) {
    if (!isLicensesService(service)) continue;
    const label = service.brand.trim() || "Other";
    const id = normalizeText(label);
    const current = counts.get(id);
    if (current) current.count += 1;
    else counts.set(id, { label, count: 1 });
  }
  return [...counts.entries()]
    .map(([id, value]) => ({ id, label: value.label, count: value.count }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** Apply the search query and category together. */
export function filterLicensesServices(services: Service[], filters: LicensesServiceFilters): Service[] {
  return services.filter((service) => {
    if (!isLicensesService(service)) return false;
    if (
      filters.categoryId !== ALL_CATEGORIES &&
      normalizeText(service.brand) !== filters.categoryId
    ) {
      return false;
    }
    return matchesQuery(service, filters.query);
  });
}

/** Page slice without duplicate cards. */
export function pageServices(services: Service[], visibleCount: number, pageSize = LICENSES_PAGE_SIZE) {
  const seen = new Set<string>();
  const unique: Service[] = [];
  for (const service of services) {
    if (seen.has(service.id)) continue;
    seen.add(service.id);
    unique.push(service);
  }
  const safeCount = Math.max(pageSize, visibleCount);
  return unique.slice(0, safeCount);
}

/** Next visible count after "Show more". Never goes past the filtered total. */
export function nextVisibleCount(current: number, total: number, pageSize = LICENSES_PAGE_SIZE): number {
  return Math.min(total, Math.max(0, current) + pageSize);
}

/** Delivery speed as four signal bars, same rule as the rest of the storefront. */
export function deliveryBars(deliveryTime: string): number {
  const text = deliveryTime.toLowerCase();
  if (text.includes("instant")) return 4;
  if (text.includes("min")) return 3;
  if (text.includes("hour") || text.includes("hr") || /\d\s*h\b/.test(text)) return 2;
  return 1;
}

/** Split "9,060 TZS" into the big number and the small currency label. */
export function splitPriceLabel(formatted: string): { amount: string; currency: string } {
  const trimmed = formatted.trim();
  const index = trimmed.lastIndexOf(" ");
  if (index === -1) return { amount: trimmed, currency: "" };
  return { amount: trimmed.slice(0, index), currency: trimmed.slice(index + 1) };
}
