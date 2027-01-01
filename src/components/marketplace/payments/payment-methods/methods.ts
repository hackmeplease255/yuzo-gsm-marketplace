import { FIMIPAY_METHODS, type FimipayMethod } from "@/lib/fimipay.functions";
import type { PaymentMethodFlow, PaymentMethodOption } from "../types";

type MethodDetail = Omit<PaymentMethodOption, "id">;

/**
 * Catalog of the methods supported by the existing Fimi Pay integration. The
 * backend accepts exactly these six method strings, so every entry maps 1:1 to
 * `FIMIPAY_METHODS`. The picker only renders the subset returned by the
 * availability probe, so unconfigured providers are never advertised.
 */
const METHOD_DETAILS: Record<FimipayMethod, MethodDetail> = {
  "M-Pesa": {
    label: "M-Pesa",
    shortLabel: "M-Pesa",
    flow: "mobile-money",
    group: "mobile",
    badge: "Phone prompt",
    description: "Approve a payment prompt on your Vodacom M-Pesa line.",
    tone: "mpesa",
  },
  "Tigo Pesa (Mixx by Yas)": {
    label: "Mixx by Yas",
    shortLabel: "Mixx by Yas",
    flow: "mobile-money",
    group: "mobile",
    badge: "Phone prompt",
    description: "Approve a payment prompt on your Mixx by Yas (Tigo Pesa) line.",
    tone: "mixx",
  },
  "Airtel Money": {
    label: "Airtel Money",
    shortLabel: "Airtel Money",
    flow: "mobile-money",
    group: "mobile",
    badge: "Phone prompt",
    description: "Approve a payment prompt on your Airtel Money line.",
    tone: "airtel",
  },
  HaloPesa: {
    label: "HaloPesa",
    shortLabel: "HaloPesa",
    flow: "mobile-money",
    group: "mobile",
    badge: "Phone prompt",
    description: "Approve a payment prompt on your HaloPesa line.",
    tone: "halo",
  },
  "Bank transfer": {
    label: "Bank transfer",
    shortLabel: "Bank transfer",
    flow: "hosted",
    group: "hosted",
    badge: "Secure checkout",
    description: "Pay from your bank on the secure Fimi Pay checkout page.",
    tone: "bank",
  },
  Card: {
    label: "Card",
    shortLabel: "Card",
    flow: "hosted",
    group: "hosted",
    badge: "Secure checkout",
    description: "Pay by debit or credit card on the secure Fimi Pay checkout page.",
    tone: "card",
  },
};

export const PAYMENT_METHOD_OPTIONS: PaymentMethodOption[] = FIMIPAY_METHODS.map((id) => ({
  id,
  ...METHOD_DETAILS[id],
}));

const METHOD_MAP = new Map<string, PaymentMethodOption>(
  PAYMENT_METHOD_OPTIONS.map((option) => [option.id, option]),
);

/** Looks up a method by its stored provider string (returns undefined for unknown/manual methods). */
export function methodOption(id: string | null | undefined): PaymentMethodOption | undefined {
  return id ? METHOD_MAP.get(id) : undefined;
}

export function isHostedMethod(id: string | null | undefined): boolean {
  return methodOption(id)?.flow === "hosted" || id === "Bank transfer" || id === "Card";
}

export function isMobileMoneyMethod(id: string | null | undefined): boolean {
  return methodOption(id)?.flow === "mobile-money";
}

export function methodFlow(id: string | null | undefined): PaymentMethodFlow | null {
  return methodOption(id)?.flow ?? null;
}

/** Human-friendly method label for known Fimi Pay methods; falls back to the stored string. */
export function methodLabel(id: string | null | undefined): string {
  if (!id) return "—";
  return methodOption(id)?.label ?? id;
}

/** Returns the configured methods in Fimi Pay display order, grouped for the picker. */
export function groupAvailableMethods(available: readonly FimipayMethod[]) {
  const allowed = new Set<string>(available);
  const mobile: PaymentMethodOption[] = [];
  const hosted: PaymentMethodOption[] = [];
  for (const option of PAYMENT_METHOD_OPTIONS) {
    if (!allowed.has(option.id)) continue;
    if (option.group === "mobile") mobile.push(option);
    else hosted.push(option);
  }
  return [
    { id: "mobile" as const, title: "Mobile money", options: mobile },
    { id: "hosted" as const, title: "Bank transfer & card", options: hosted },
  ].filter((group) => group.options.length > 0);
}
