import { describe, expect, it } from "vitest";
import type { Service } from "@/lib/marketplace";
import {
  RENTAL_PAGE_SIZE,
  buildRentalCategories,
  deliveryBars,
  filterRentalServices,
  isRentalService,
  matchesQuery,
  nextVisibleCount,
  pageServices,
  splitPriceLabel,
} from "./rental-service.logic";
import { ALL_CATEGORIES } from "./rental-service.types";

function makeService(id: number, overrides: Partial<Service> = {}): Service {
  return {
    id: `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`,
    slug: `service-${id}`,
    name: `Service ${id}`,
    category: "rental",
    brand: "Samsung",
    description: "Owner verified FRP service.",
    duration_hours: null,
    delivery_time: "5-10 min",
    price: 1000 + id,
    available: true,
    requires_imei: true,
    rank: null,
    is_new: false,
    is_pick: null,
    created_at: "2026-12-16T12:01:54.444499+00:00",
    ...overrides,
  };
}

const rows: Service[] = [
  makeService(1, {
    slug: "frp-samsung",
    name: "Samsung FRP Service (Owner Verified)",
    brand: "Samsung",
    description: "FRP service for owner-verified Samsung devices.",
    delivery_time: "1-24 h",
  }),
  makeService(2, {
    slug: "network-unlock",
    name: "Network Unlock by IMEI (Supported Carriers)",
    brand: "IMEI",
    description: "Carrier network unlock for supported devices.",
    delivery_time: "1-3 days",
  }),
  makeService(3, {
    slug: "iapro-erase",
    name: "IAPro Passcode Erase iPhone & iPad iOS 18-27.x License",
    brand: "IAPro",
    description: "License key for supported iPhone and iPad passcode erase.",
  }),
  makeService(4, { slug: "unrelated", name: "TSM Tool Rent", category: "licenses", brand: "TSM" }),
];

describe("IMEI service catalogue scope", () => {
  it("keeps only rows from the existing IMEI catalogue category", () => {
    expect(isRentalService(rows[0]!)).toBe(true);
    expect(isRentalService(rows[3]!)).toBe(false);
    expect(filterRentalServices(rows, { query: "", categoryId: ALL_CATEGORIES })).toHaveLength(3);
  });

  it("sorts categories alphabetically and counts real services per brand", () => {
    expect(buildRentalCategories(rows)).toEqual([
      { id: "iapro", label: "IAPro", count: 1 },
      { id: "imei", label: "IMEI", count: 1 },
      { id: "samsung", label: "Samsung", count: 1 },
    ]);
  });
});

describe("IMEI search and filters", () => {
  it("matches name, brand, description, FRP, IMEI and serial keywords", () => {
    expect(matchesQuery(rows[0]!, "frp samsung")).toBe(true);
    expect(matchesQuery(rows[2]!, "iphone passcode")).toBe(true);
    expect(matchesQuery(rows[2]!, "serial")).toBe(true);
    expect(matchesQuery(rows[1]!, "imei")).toBe(true);
    expect(matchesQuery(rows[0]!, "ipad")).toBe(false);
  });

  it("applies search and category together", () => {
    expect(filterRentalServices(rows, { query: "frp", categoryId: "samsung" })).toHaveLength(1);
    expect(filterRentalServices(rows, { query: "frp", categoryId: "imei" })).toHaveLength(0);
    expect(filterRentalServices(rows, { query: "unlock", categoryId: "imei" })).toHaveLength(1);
  });

  it("ignores case, accents and extra spaces", () => {
    expect(matchesQuery(rows[2]!, "  IPHONE   Passcode ")).toBe(true);
    expect(matchesQuery(rows[2]!, "RéSUMé")).toBe(false);
  });
});

describe("IMEI pagination", () => {
  const many = Array.from({ length: RENTAL_PAGE_SIZE * 2 + 3 }, (_, index) => makeService(index));

  it("shows the first page and reveals more without duplicates", () => {
    const first = pageServices(many, RENTAL_PAGE_SIZE);
    expect(first).toHaveLength(RENTAL_PAGE_SIZE);
    expect(new Set(first.map((row) => row.id)).size).toBe(first.length);

    const next = nextVisibleCount(RENTAL_PAGE_SIZE, many.length);
    expect(next).toBe(RENTAL_PAGE_SIZE * 2);
    const second = pageServices(many, next);
    expect(second).toHaveLength(RENTAL_PAGE_SIZE * 2);
    expect(new Set(second.map((row) => row.id)).size).toBe(second.length);
    expect(second.slice(0, RENTAL_PAGE_SIZE).map((row) => row.id)).toEqual(
      first.map((row) => row.id),
    );
  });

  it("stops at the filtered total", () => {
    expect(nextVisibleCount(RENTAL_PAGE_SIZE * 2, many.length)).toBe(many.length);
    expect(nextVisibleCount(RENTAL_PAGE_SIZE * 2, many.length)).toBe(many.length);
  });

  it("removes duplicate rows from the slice", () => {
    const withDuplicate = [...many.slice(0, 2), many[0]!, ...many.slice(2, 4)];
    expect(pageServices(withDuplicate, 10).map((row) => row.id)).toEqual(
      many.slice(0, 4).map((row) => row.id),
    );
  });
});

describe("IMEI card helpers", () => {
  it("derives delivery bars and price labels", () => {
    expect(deliveryBars("Instant")).toBe(4);
    expect(deliveryBars("5-10 min")).toBe(3);
    expect(deliveryBars("1-24 h")).toBe(2);
    expect(deliveryBars("1-3 days")).toBe(1);
    expect(splitPriceLabel("45,000 TZS")).toEqual({ amount: "45,000", currency: "TZS" });
  });
});
