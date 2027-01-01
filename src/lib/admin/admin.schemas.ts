import { z } from "zod";

export const uuidSchema = z.string().uuid();
export const priceSchema = z.number().int().min(1).max(1_000_000_000);

const safeAssetUrl = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (value) => value === "" || /^(https?:\/\/[^\s/\\]|\/[^\s/\\])/i.test(value),
    "Asset URL must be an https URL or a site path",
  )
  .default("");

const nullableInt = (min: number, max: number) =>
  z
    .union([z.number().int().min(min).max(max), z.null()])
    .optional()
    .transform((value) => (value === undefined ? null : value));

export const idempotencyKeySchema = z.string().trim().min(8).max(120).optional();

export const updateServicePriceSchema = z.object({
  serviceId: uuidSchema,
  price: priceSchema,
  available: z.boolean().optional(),
});

export const saveServiceSchema = z
  .object({
    id: uuidSchema.nullable().optional(),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers and hyphens"),
    name: z.string().trim().min(2).max(160),
    category: z.enum(["imei", "licenses", "rental", "files"]),
    brand: z.string().trim().min(1).max(60),
    description: z.string().max(2000).default(""),
    durationHours: nullableInt(1, 10000),
    deliveryTime: z.string().trim().min(1).max(40),
    price: priceSchema,
    available: z.boolean().default(true),
    requiresImei: z.boolean().default(false),
    isNew: z.boolean().default(false),
    isPick: z.union([z.enum(["unlocktool", "chimera", "rental"]), z.null()]).default(null),
    rank: nullableInt(1, 9999),
    artworkUrl: safeAssetUrl,
    brandLogoUrl: safeAssetUrl,
  })
  .superRefine((value, ctx) => {
    if (value.category === "rental" && value.durationHours === null) {
      ctx.addIssue({
        code: "custom",
        path: ["durationHours"],
        message: "Rental services need a duration in hours",
      });
    }
  });

export const serviceArchiveSchema = z.object({
  serviceId: uuidSchema,
  archive: z.boolean(),
});

export const deleteServiceSchema = z.object({ serviceId: uuidSchema });

export const updateOrderStatusSchema = z.object({
  id: uuidSchema,
  status: z.enum(["pending", "processing", "success", "rejected", "cancelled"]),
  reply: z.string().max(500).default(""),
});

export const updateTicketSchema = z.object({
  id: uuidSchema,
  status: z.enum(["open", "in_progress", "resolved"]),
  reply: z.string().max(3000).default(""),
});

export const setAdminRoleSchema = z.object({
  userId: uuidSchema,
  grant: z.boolean(),
});

export const maintenanceSchema = z.object({
  enabled: z.boolean(),
  message: z.string().max(500).default(""),
});

export const updateCustomerProfileSchema = z.object({
  userId: uuidSchema,
  displayName: z.string().trim().max(80).default(""),
  username: z
    .string()
    .trim()
    .max(40)
    .refine(
      (value) => value === "" || /^[a-z0-9._-]{3,40}$/i.test(value),
      "Username must be 3-40 characters using letters, numbers, dots, dashes or underscores",
    )
    .default(""),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine(
      (value) => value === "" || /^[0-9+() -]{5,30}$/.test(value),
      "Enter a valid phone number",
    )
    .default(""),
});

export const suspendCustomerSchema = z.object({
  userId: uuidSchema,
  suspend: z.boolean(),
  until: z.string().datetime({ offset: true }).nullable().optional(),
  reason: z.string().trim().max(500).default(""),
});

export const adjustWalletSchema = z.object({
  userId: uuidSchema,
  direction: z.enum(["credit", "debit"]),
  amount: priceSchema,
  reason: z.string().trim().min(3).max(300),
  reference: z.string().trim().max(120).default(""),
  idempotencyKey: idempotencyKeySchema,
});

export const refundOrderSchema = z.object({
  orderId: uuidSchema,
  amount: priceSchema,
  reason: z.string().trim().min(3).max(300),
  idempotencyKey: idempotencyKeySchema,
});

export const updateBrandingSchema = z.object({
  logoUrl: safeAssetUrl,
  compactLogoUrl: safeAssetUrl,
  faviconUrl: safeAssetUrl,
  adminLogoUrl: safeAssetUrl,
  authArtworkUrl: safeAssetUrl,
});
