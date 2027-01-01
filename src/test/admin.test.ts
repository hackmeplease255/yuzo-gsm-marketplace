import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  adjustWalletSchema,
  refundOrderSchema,
  saveServiceSchema,
  suspendCustomerSchema,
  updateBrandingSchema,
  updateOrderStatusSchema,
} from "@/lib/admin/admin.schemas";
import { NO_ADMIN_CAPABILITIES, parseCapabilities } from "@/lib/admin/admin.permissions";

const USER_ID = "22222222-2222-4222-8222-222222222222";
const ORDER_ID = "11111111-1111-4111-8111-111111111111";

const serviceBase = {
  slug: "unlocktool-rental",
  name: "UnlockTool Rental",
  category: "rental" as const,
  brand: "UnlockTool",
  description: "Time-boxed licence rental",
  durationHours: 24,
  deliveryTime: "Instant",
  price: 12000,
};

describe("administrator schemas", () => {
  it("accepts a complete service and defaults optional artwork to an empty string", () => {
    const parsed = saveServiceSchema.parse(serviceBase);
    expect(parsed.artworkUrl).toBe("");
    expect(parsed.brandLogoUrl).toBe("");
    expect(parsed.available).toBe(true);
  });

  it("requires rental duration and rejects unsafe asset URLs", () => {
    expect(saveServiceSchema.safeParse({ ...serviceBase, durationHours: null }).success).toBe(
      false,
    );
    for (const artworkUrl of [
      "javascript:alert(1)",
      "//evil.example/logo.png",
      "/\\evil.example/logo.png",
      "not a url",
    ]) {
      expect(saveServiceSchema.safeParse({ ...serviceBase, artworkUrl }).success).toBe(false);
    }
    for (const artworkUrl of ["/brands/unlocktool.png", "https://cdn.example.com/art.webp"]) {
      expect(saveServiceSchema.safeParse({ ...serviceBase, artworkUrl }).success).toBe(true);
    }
  });

  it("rejects malformed service slugs and non-integer prices", () => {
    expect(saveServiceSchema.safeParse({ ...serviceBase, slug: "Bad Slug" }).success).toBe(false);
    expect(saveServiceSchema.safeParse({ ...serviceBase, price: 12.5 }).success).toBe(false);
    expect(saveServiceSchema.safeParse({ ...serviceBase, price: 0 }).success).toBe(false);
  });

  it("validates manual refunds and wallet adjustments", () => {
    expect(
      refundOrderSchema.safeParse({ orderId: ORDER_ID, amount: 5000, reason: "Goodwill" }).success,
    ).toBe(true);
    expect(
      refundOrderSchema.safeParse({ orderId: ORDER_ID, amount: 0, reason: "Goodwill" }).success,
    ).toBe(false);
    expect(
      refundOrderSchema.safeParse({ orderId: ORDER_ID, amount: 5000, reason: "no" }).success,
    ).toBe(false);
    expect(
      adjustWalletSchema.safeParse({
        userId: USER_ID,
        direction: "debit",
        amount: 500,
        reason: "Correction",
        idempotencyKey: "short",
      }).success,
    ).toBe(false);
    expect(
      adjustWalletSchema.safeParse({
        userId: USER_ID,
        direction: "credit",
        amount: 500,
        reason: "Correction",
        reference: "TICKET-42",
        idempotencyKey: "correction-0001",
      }).success,
    ).toBe(true);
  });

  it("only allows supported manual order statuses", () => {
    expect(updateOrderStatusSchema.safeParse({ id: ORDER_ID, status: "refunded" }).success).toBe(
      false,
    );
    expect(updateOrderStatusSchema.safeParse({ id: ORDER_ID, status: "processing" }).success).toBe(
      true,
    );
  });

  it("accepts temporary or indefinite suspensions with ISO timestamps", () => {
    expect(
      suspendCustomerSchema.safeParse({
        userId: USER_ID,
        suspend: true,
        until: null,
        reason: "Abuse",
      }).success,
    ).toBe(true);
    expect(
      suspendCustomerSchema.safeParse({
        userId: USER_ID,
        suspend: true,
        until: "2026-12-31T23:59:00.000Z",
        reason: "Abuse",
      }).success,
    ).toBe(true);
    expect(
      suspendCustomerSchema.safeParse({
        userId: USER_ID,
        suspend: true,
        until: "tomorrow",
        reason: "Abuse",
      }).success,
    ).toBe(false);
  });

  it("rejects unsafe branding asset URLs", () => {
    expect(
      updateBrandingSchema.safeParse({
        logoUrl: "",
        compactLogoUrl: "",
        faviconUrl: "",
        adminLogoUrl: "",
        authArtworkUrl: "",
      }).success,
    ).toBe(true);
    expect(
      updateBrandingSchema.safeParse({
        logoUrl: "https://cdn.example.com/logo.png",
        compactLogoUrl: "",
        faviconUrl: "/favicon.ico",
        adminLogoUrl: "",
        authArtworkUrl: "",
      }).success,
    ).toBe(true);
    for (const logoUrl of [
      "//evil.example/logo.png",
      "/\\evil.example/logo.png",
      "javascript:alert(1)",
    ]) {
      expect(
        updateBrandingSchema.safeParse({
          logoUrl,
          compactLogoUrl: "",
          faviconUrl: "",
          adminLogoUrl: "",
          authArtworkUrl: "",
        }).success,
      ).toBe(false);
    }
  });
});

describe("administrator capabilities", () => {
  it("maps snake_case capability flags and ignores everything else", () => {
    const parsed = parseCapabilities({
      upgrade: true,
      assets_bucket: true,
      suspension: true,
      profile_editing: true,
      wallet_adjustments: true,
      manual_refunds: true,
      branding: true,
      service_archive: true,
      service_artwork: true,
      is_admin: true,
    });
    expect(parsed).toEqual({
      upgrade: true,
      assetsBucket: true,
      suspension: true,
      profileEditing: true,
      walletAdjustments: true,
      manualRefunds: true,
      branding: true,
      serviceArchive: true,
      serviceArtwork: true,
    });
  });

  it("fails closed on missing or malformed capability payloads", () => {
    expect(parseCapabilities(null)).toEqual(NO_ADMIN_CAPABILITIES);
    expect(parseCapabilities(["upgrade"])).toEqual(NO_ADMIN_CAPABILITIES);
    expect(parseCapabilities({ upgrade: "true" })).toEqual(NO_ADMIN_CAPABILITIES);
  });
});

describe("administrator upgrade SQL safety invariants", () => {
  const sql = readFileSync(resolve(process.cwd(), "deploy/admin-upgrade.sql"), "utf8");

  it("revokes execute from public and grants it explicitly on every new function", () => {
    const names = new Set(
      [...sql.matchAll(/create or replace function public\.([a-z0-9_]+)\(/g)].map(
        (match) => match[1],
      ),
    );
    expect(names.size).toBeGreaterThanOrEqual(12);
    for (const name of names) {
      expect(sql).toContain(`revoke all on function public.${name}(`);
      expect(sql).toContain(`grant execute on function public.${name}(`);
    }
  });

  it("keeps admin checks, row locks and security definer search paths in financial RPCs", () => {
    expect(sql).toContain("for update");
    expect(sql).toContain("not public.has_role(uid, 'admin')");
    expect(sql).toContain("security definer set search_path = public");
    expect(sql).toContain("idempotency_key text not null unique");
    expect(sql).toContain("already_refunded");
    expect(sql).toContain("pg_advisory_xact_lock");
  });
});
