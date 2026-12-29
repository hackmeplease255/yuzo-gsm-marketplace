import { categoryLabel, type Service } from "@/lib/marketplace";
import { toolProfiles } from "./servicePage.data";
import type {
  ServiceHighlight,
  ServicePageField,
  ServicePageFieldId,
  ServicePageFormValues,
  ServicePageSpec,
  ToolProfile,
} from "./types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const BRAND_ALIASES: Record<string, string> = {
  unlocktool: "UnlockTool",
  unlock: "UnlockTool",
  chimeratool: "Chimera",
  chimera: "Chimera",
  dftpro: "DFT Pro",
  dft: "DFT Pro",
  tsm: "TSM",
  tsmtool: "TSM",
  amt: "AMT",
  androidmultitool: "AMT",
  phoenix: "Phoenix",
  phoenixservicetool: "Phoenix",
  "053llm": "053LLM",
  "053llmtool": "053LLM",
  mdmfix: "MDM Fix",
  mdmfixtool: "MDM Fix",
  cerberus: "Cerberus",
  fenix: "Fenix",
  fenixpro: "Fenix",
  iapro: "IAPro",
  iap: "IAPro",
  iezpro: "IEZPro",
  otix: "OTIX",
  eft: "EFT Pro",
  eftpro: "EFT Pro",
  imei: "IMEI",
  samsung: "Samsung",
  xiaomi: "Xiaomi",
  tecno: "Tecno",
  files: "Files",
};

function compactKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function fallbackProfile(service: Service): ToolProfile {
  const category = categoryLabel(service.category) ?? service.category;
  const follows = [
    `The service category is ${category}.`,
    `The current delivery window is ${service.delivery_time}.`,
    service.requires_imei
      ? "This service requires your device IMEI or serial number."
      : "No device IMEI is required for this service.",
    "Check the exact model and eligibility before ordering.",
    "Use this service only for devices you own or are authorized to service.",
    "Order updates appear in your TECHFIX UNLOCKER HUB account.",
  ];
  return {
    key: service.brand,
    name: service.brand,
    summary: `${service.description} Delivery: ${service.delivery_time}.`,
    overview: `${service.brand} service listed on TECHFIX UNLOCKER HUB. ${service.description} Compatibility depends on the device model and the details reviewed by our team before fulfilment.`,
    features: follows,
    brands: [service.brand],
    resources: [],
    offerLabel: `View all ${service.brand} offers`,
    searchTerm: service.brand,
  };
}

/** Finds the page content for the service's real brand, with a safe fallback for new rows. */
export function getToolProfile(service: Pick<Service, "brand" | "category" | "description" | "delivery_time" | "requires_imei">): ToolProfile {
  if (service.brand in toolProfiles) return toolProfiles[service.brand]!;
  const compact = compactKey(service.brand);
  const alias = BRAND_ALIASES[compact];
  if (alias && toolProfiles[alias]) return toolProfiles[alias]!;
  const match = Object.values(toolProfiles).find(
    (profile) => compactKey(profile.key) === compact || compactKey(profile.name) === compact,
  );
  if (match) return match;
  return fallbackProfile(service as Service);
}

/** Delivery speed as four signal bars. */
export function deliveryBars(deliveryTime: string): number {
  const text = deliveryTime.toLowerCase();
  if (text.includes("instant")) return 4;
  if (text.includes("min")) return 3;
  if (text.includes("hour") || text.includes("hr") || /\d\s*h\b/.test(text)) return 2;
  return 1;
}

/** Split "127,467 TZS" into the big number and the small currency label. */
export function splitPriceLabel(formatted: string): { amount: string; currency: string } {
  const trimmed = formatted.trim();
  const index = trimmed.lastIndexOf(" ");
  if (index === -1) return { amount: trimmed, currency: "" };
  return { amount: trimmed.slice(0, index), currency: trimmed.slice(index + 1) };
}

function imeiField(): ServicePageField {
  return {
    id: "imei",
    label: "Enter IMEI or Serial Number",
    placeholder: "Enter your device IMEI or serial number",
    hint: "Dial *#06# on the device to find its IMEI. For devices you own or are authorized to service.",
    required: true,
    minLength: 8,
    maxLength: 40,
    multiline: false,
    inputMode: "numeric",
    autoComplete: "off",
  };
}

function emailField(brand: string): ServicePageField {
  return {
    id: "email",
    label: "Enter Email",
    placeholder: "Email",
    hint: `Create your account on the official ${brand} website first, using the same email.`,
    required: true,
    minLength: 5,
    maxLength: 254,
    multiline: false,
    inputMode: "text",
    autoComplete: "email",
  };
}

function usernameField(brand: string): ServicePageField {
  return {
    id: "username",
    label: "Enter Username",
    placeholder: "Username",
    hint: `Use the username of your existing ${brand} account. Create one on the official ${brand} website if you do not have it yet.`,
    required: true,
    minLength: 3,
    maxLength: 80,
    multiline: false,
    inputMode: "text",
    autoComplete: "username",
  };
}

function deviceModelField(required: boolean): ServicePageField {
  return {
    id: "deviceModel",
    label: required ? "Device model" : "Device model (optional)",
    placeholder: "e.g. Samsung Galaxy A15",
    hint: "Enter the exact model so our team can check compatibility before fulfilment.",
    required,
    minLength: required ? 2 : 0,
    maxLength: 80,
    multiline: false,
    inputMode: "text",
    autoComplete: "off",
  };
}

function preferredTimeField(): ServicePageField {
  return {
    id: "preferredTime",
    label: "Preferred start time (optional)",
    placeholder: "e.g. today after 4 pm",
    hint: "Rental access starts when our team activates the order, not at submission.",
    required: false,
    minLength: 0,
    maxLength: 80,
    multiline: false,
    inputMode: "text",
    autoComplete: "off",
  };
}

function softwareVersionField(): ServicePageField {
  return {
    id: "softwareVersion",
    label: "Software / firmware version (optional)",
    placeholder: "e.g. A155FXXU3CXL1",
    hint: "Share the build or firmware version if you know it. Our team confirms the correct file.",
    required: false,
    minLength: 0,
    maxLength: 80,
    multiline: false,
    inputMode: "text",
    autoComplete: "off",
  };
}

function noteFieldFor(service: Service): ServicePageField {
  const placeholders: Record<string, string> = {
    licenses: "Any extra activation instructions (optional)",
    rental: "Anything our team should know about the rental (optional)",
    files: "Extra file or device details (optional)",
    imei: "Device model, carrier or any extra details (optional)",
  };
  return {
    id: "note",
    label: "Additional instructions (optional)",
    placeholder: placeholders[service.category] ?? "Device model, carrier or any extra details (optional)",
    hint: "Add any detail that helps our team complete the service.",
    required: false,
    minLength: 0,
    maxLength: 300,
    multiline: true,
    inputMode: "text",
    autoComplete: "off",
  };
}

/** Dynamic order fields for one catalogue service. */
export function buildServicePageSpec(service: Service): ServicePageSpec {
  const fields: ServicePageField[] = [];
  // IMEI is always shown and required when the service row needs it, in every category.
  if (service.requires_imei) fields.push(imeiField());

  if (service.category === "licenses") {
    // Keep the existing license contract: Email + Username are packed into note.
    fields.push(emailField(service.brand));
    fields.push(usernameField(service.brand));
    fields.push(noteFieldFor(service));
  } else if (service.category === "rental") {
    fields.push(deviceModelField(true));
    fields.push(preferredTimeField());
    fields.push(noteFieldFor(service));
  } else if (service.category === "files") {
    fields.push(deviceModelField(true));
    fields.push(softwareVersionField());
    fields.push(noteFieldFor(service));
  } else {
    fields.push(deviceModelField(false));
    fields.push(noteFieldFor(service));
  }

  const category = categoryLabel(service.category) ?? service.category;
  return { fields, summary: `${category} · ${service.delivery_time}` };
}

/** Longest note accepted by the place_order contract. */
export const ORDER_NOTE_MAX = 500;

function fieldValue(values: ServicePageFormValues, id: ServicePageFieldId): string {
  const raw = (values as Record<string, string | undefined>)[id];
  return (raw ?? "").trim();
}

/** Client-side mirror of the place_order checks. The server still enforces them. */
export function validateOrderForm(spec: ServicePageSpec, values: ServicePageFormValues): string | null {
  for (const field of spec.fields) {
    const value = fieldValue(values, field.id);
    if (!value) {
      if (!field.required) continue;
      return field.id === "imei"
        ? "Enter your device IMEI or serial number."
        : field.id === "email"
          ? "Enter the email address for your tool account."
          : `${field.label} is required for this service.`;
    }
    if (field.id === "email" && !EMAIL_PATTERN.test(value)) {
      return "Enter a valid email address, for example name@example.com.";
    }
    if (value.length < field.minLength) {
      return field.id === "imei"
        ? "Enter a valid IMEI or serial number (at least 8 characters)."
        : `${field.label} must be at least ${field.minLength} characters.`;
    }
    if (value.length > field.maxLength) {
      return `${field.label} must be ${field.maxLength} characters or fewer.`;
    }
  }
  return null;
}

/** Builds the note stored on the order, keeping the existing place_order contract. */
export function buildOrderNote(service: Service, values: ServicePageFormValues): string {
  if (service.category === "licenses") {
    const parts = [
      `Email: ${fieldValue(values, "email")}`,
      `Username: ${fieldValue(values, "username")}`,
    ].filter((part) => part.split(": ")[1]);
    const extra = fieldValue(values, "note");
    return extra ? `${parts.join(" | ")}\nNotes: ${extra}` : parts.join(" | ");
  }
  const lines: string[] = [];
  const model = fieldValue(values, "deviceModel");
  if (model) lines.push(`Device model: ${model}`);
  const preferred = fieldValue(values, "preferredTime");
  if (preferred) lines.push(`Preferred start time: ${preferred}`);
  const version = fieldValue(values, "softwareVersion");
  if (version) lines.push(`Software version: ${version}`);
  const note = fieldValue(values, "note");
  if (note) lines.push(`Notes: ${note}`);
  return lines.join("\n");
}

/** Full client-side order check: fields plus the note length limit. */
export function validateOrder(
  service: Service,
  spec: ServicePageSpec,
  values: ServicePageFormValues,
): string | null {
  const fieldIssue = validateOrderForm(spec, values);
  if (fieldIssue) return fieldIssue;
  if (buildOrderNote(service, values).length > ORDER_NOTE_MAX) {
    return `Order details must be ${ORDER_NOTE_MAX} characters or fewer.`;
  }
  return null;
}

function periodLabel(service: Service): string {
  if (typeof service.duration_hours === "number" && service.duration_hours > 0) {
    return service.duration_hours >= 24
      ? `${Math.round(service.duration_hours / 24)} day(s)`
      : `${service.duration_hours} hour(s)`;
  }
  return service.delivery_time;
}

/** Product-specific information shown in the overview tab. */
export function productHighlights(service: Service): ServiceHighlight[] {
  if (service.category === "licenses") {
    return [
      { label: "What you provide", value: "Email and username of your tool account" },
      { label: "Activation", value: "Done by our team on the official tool" },
      { label: "Delivery", value: service.delivery_time },
      { label: "If rejected", value: "Refunded to your wallet" },
    ];
  }
  if (service.category === "rental") {
    return [
      { label: "What you provide", value: "Device model and preferred start time" },
      { label: "Rental period", value: periodLabel(service) },
      { label: "Access starts", value: "When our team activates the order" },
      { label: "Expiry", value: "Live countdown in My orders" },
    ];
  }
  if (service.category === "files") {
    return [
      { label: "What you provide", value: "Device model and firmware version" },
      { label: "Delivery", value: service.delivery_time },
      { label: "File access", value: "Instructions attached to your order" },
      { label: "If rejected", value: "Refunded to your wallet" },
    ];
  }
  return [
    {
      label: "What you provide",
      value: service.requires_imei
        ? "IMEI or serial number and device model"
        : "Device model and order details",
    },
    { label: "Delivery", value: service.delivery_time },
    { label: "Reviewed by", value: "TECHFIX UNLOCKER HUB team" },
    { label: "If rejected", value: "Refunded to your wallet" },
  ];
}

/** Login form checks before calling Supabase Auth. */
export function validateLogin(email: string, password: string): string | null {
  const clean = email.trim();
  if (!clean) return "Enter the email address for your account.";
  if (!EMAIL_PATTERN.test(clean)) {
    return "Enter a valid email address, for example name@example.com.";
  }
  if (!password) return "Enter your password.";
  return null;
}

/** Maps Supabase Auth errors to clear customer messages. */
export function friendlyAuthError(caught: unknown): string {
  const err = caught as { message?: string; code?: string; status?: number } | null;
  const message = err?.message ?? "";
  const code = err?.code ?? "";
  if (/invalid login credentials/i.test(message) || code === "invalid_credentials") {
    return "Incorrect email or password. Check your details and try again.";
  }
  if (/email not confirmed/i.test(message) || code === "email_not_confirmed") {
    return "Your email address is not confirmed yet. Open the confirmation link we sent you.";
  }
  if (/failed to fetch|network|load failed|fetch failed/i.test(message)) {
    return "Network error. Check your internet connection and try again.";
  }
  if (/rate limit|too many/i.test(message) || err?.status === 429) {
    return "Too many attempts. Wait a moment and try again.";
  }
  return "Unable to sign in right now. Please try again.";
}

/**
 * Related services: same brand first, then same category. Matches the
 * reference sidebar with up to four compact cards, always from real data.
 */
export function pickRelatedServices(services: Service[], current: Service, limit = 4): Service[] {
  const rank = (item: Service) => {
    const sameBrand = item.brand === current.brand;
    const sameCategory = item.category === current.category;
    if (sameBrand && sameCategory) return 0;
    if (sameBrand) return 1;
    if (sameCategory) return 2;
    return 3;
  };
  return services
    .filter(
      (item) =>
        item.id !== current.id &&
        item.available &&
        (item.brand === current.brand || item.category === current.category),
    )
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
    .slice(0, limit);
}
