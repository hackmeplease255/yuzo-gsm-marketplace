import { categoryLabel, type Service } from "@/lib/marketplace";
import type { QuickOrderField, QuickOrderFormValues, QuickOrderMetaItem, QuickOrderSpec } from "./types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Desktop opens the Quick Order modal instead of navigating away.
 * Catalogue and category cards pass allowSmallScreens so phones and tablets
 * open the same order flow as a bottom sheet. The public homepage leaves that
 * option off and keeps its existing link navigation.
 */
export function shouldOpenQuickOrder(
  event: {
    defaultPrevented: boolean;
    button: number;
    metaKey: boolean;
    ctrlKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
  },
  allowSmallScreens = false,
): boolean {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return false;
  }
  if (allowSmallScreens) return true;
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(min-width: 1024px)").matches;
}

/** Delivery speed as four signal bars, same rule as the hero cards. */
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

function imeiField(): QuickOrderField {
  return {
    id: "imei",
    label: "IMEI / serial number",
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

/** Required inputs depend on the selected service, never on a hardcoded product. */
function noteFieldFor(service: Service): QuickOrderField {
  if (service.category === "licenses") {
    return {
      id: "note",
      label: "Account username / activation details",
      placeholder: "Enter your existing account username or new account email",
      hint: `Use the same email as your ${service.brand} account. Activation is attached to the details below.`,
      required: true,
      minLength: 3,
      maxLength: 500,
      multiline: true,
      inputMode: "text",
      autoComplete: "off",
    };
  }
  if (service.category === "rental") {
    return {
      id: "note",
      label: "Order details",
      placeholder: "Tell us your device model or any instructions",
      hint: "Rental access starts when our team activates the order. The timer uses the real expiry time.",
      required: false,
      minLength: 0,
      maxLength: 500,
      multiline: true,
      inputMode: "text",
      autoComplete: "off",
    };
  }
  if (service.category === "files") {
    return {
      id: "note",
      label: "Device and file details",
      placeholder: "Enter the exact device model and the file you need",
      hint: "Our team attaches the file instructions and any reply to your order.",
      required: false,
      minLength: 0,
      maxLength: 500,
      multiline: true,
      inputMode: "text",
      autoComplete: "off",
    };
  }
  return {
    id: "note",
    label: "Order details",
    placeholder: "Device model, carrier or any extra details",
    hint: "Add any detail that helps our team complete the service.",
    required: false,
    minLength: 0,
    maxLength: 500,
    multiline: true,
    inputMode: "text",
    autoComplete: "off",
  };
}

/** Build the modal content for one catalogue service. */
export function buildQuickOrderSpec(service: Service): QuickOrderSpec {
  const fields: QuickOrderField[] = [];
  if (service.requires_imei) fields.push(imeiField());
  fields.push(noteFieldFor(service));

  const category = categoryLabel(service.category) ?? service.category;
  const meta: QuickOrderMetaItem[] = [
    { label: "Delivery", value: service.delivery_time },
    { label: "Availability", value: service.available ? "Available now" : "Currently unavailable" },
    { label: "Category", value: category },
  ];
  if (service.duration_hours) {
    meta.push({ label: "Duration", value: `${service.duration_hours} hours` });
  }
  meta.push({ label: "Brand", value: service.brand });

  return {
    fields,
    summary: `${category} · ${service.delivery_time}`,
    meta,
  };
}

/** Client-side mirror of the place_order checks. The server still enforces them. */
export function validateOrderForm(spec: QuickOrderSpec, values: QuickOrderFormValues): string | null {
  for (const field of spec.fields) {
    const value = (values[field.id] ?? "").trim();
    if (!value) {
      if (!field.required) continue;
      return field.id === "imei"
        ? "Enter your device IMEI or serial number."
        : `${field.label} is required for this service.`;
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

/** Login form checks before calling Supabase Auth. */
export function validateGuestLogin(email: string, password: string): string | null {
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
