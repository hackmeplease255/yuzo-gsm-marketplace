/**
 * Central market configuration for the storefront.
 *
 * Only markets that the platform actually serves are listed here, together with
 * the payment routes TECHFIX UNLOCKER HUB supports in each one. Prices are stored
 * in TZS in the database; `rate` converts a TZS amount into the local currency
 * for display only (the order itself is always charged in TZS).
 *
 * The rates below are indicative display values. Replace them with the rates
 * returned by the pricing backend before using them for billing.
 */
export type PaymentId = "airtel" | "mpesa" | "mixx" | "bank" | "crypto";

export type PaymentProvider = {
  id: PaymentId;
  name: string;
  mark: string;
  tone: string;
  kind?: "bank" | "crypto";
};

export const paymentProviders: Record<PaymentId, PaymentProvider> = {
  airtel: { id: "airtel", name: "Airtel Money", mark: "airtel", tone: "airtel" },
  mpesa: { id: "mpesa", name: "M-Pesa", mark: "M-PESA", tone: "mpesa" },
  mixx: { id: "mixx", name: "Mixx by Yas", mark: "mixx", tone: "mixx" },
  bank: { id: "bank", name: "Bank transfer", mark: "Bank", tone: "bank", kind: "bank" },
  crypto: { id: "crypto", name: "Crypto", mark: "₿", tone: "crypto", kind: "crypto" },
};

export type Market = {
  code: string;
  name: string;
  currency: string;
  /** TZS per 1 unit of `currency`. Display only. */
  rate: number;
  decimals: number;
  locale: string;
  /** Payment routes live for this market. */
  payments: PaymentId[];
};

export const markets: Market[] = [
  {
    code: "tz",
    name: "Tanzania",
    currency: "TZS",
    rate: 1,
    decimals: 0,
    locale: "en-TZ",
    payments: ["airtel", "mpesa", "mixx", "bank", "crypto"],
  },
  {
    code: "ke",
    name: "Kenya",
    currency: "KES",
    rate: 19,
    decimals: 0,
    locale: "en-KE",
    payments: ["mpesa", "airtel", "bank", "crypto"],
  },
  {
    code: "ug",
    name: "Uganda",
    currency: "UGX",
    rate: 0.7,
    decimals: 0,
    locale: "en-UG",
    payments: ["airtel", "bank", "crypto"],
  },
  {
    code: "rw",
    name: "Rwanda",
    currency: "RWF",
    rate: 1.9,
    decimals: 0,
    locale: "en-RW",
    payments: ["airtel", "bank", "crypto"],
  },
  {
    code: "bi",
    name: "Burundi",
    currency: "BIF",
    rate: 0.9,
    decimals: 0,
    locale: "fr-BI",
    payments: ["airtel", "bank", "crypto"],
  },
  {
    code: "zm",
    name: "Zambia",
    currency: "ZMW",
    rate: 95,
    decimals: 0,
    locale: "en-ZM",
    payments: ["airtel", "bank", "crypto"],
  },
  {
    code: "mw",
    name: "Malawi",
    currency: "MWK",
    rate: 1.5,
    decimals: 0,
    locale: "en-MW",
    payments: ["airtel", "bank", "crypto"],
  },
  {
    code: "mz",
    name: "Mozambique",
    currency: "MZN",
    rate: 41,
    decimals: 0,
    locale: "pt-MZ",
    payments: ["mpesa", "bank", "crypto"],
  },
  {
    code: "cd",
    name: "DR Congo",
    currency: "CDF",
    rate: 0.9,
    decimals: 0,
    locale: "fr-CD",
    payments: ["airtel", "mpesa", "bank", "crypto"],
  },
  {
    code: "zw",
    name: "Zimbabwe",
    currency: "USD",
    rate: 2600,
    decimals: 2,
    locale: "en-ZW",
    payments: ["bank", "crypto"],
  },
  {
    code: "ng",
    name: "Nigeria",
    currency: "NGN",
    rate: 1.7,
    decimals: 0,
    locale: "en-NG",
    payments: ["bank", "crypto"],
  },
  {
    code: "gh",
    name: "Ghana",
    currency: "GHS",
    rate: 170,
    decimals: 2,
    locale: "en-GH",
    payments: ["bank", "crypto"],
  },
];

export const defaultMarket: Market = markets[0]!;
export const MARKET_STORAGE_KEY = "tfx-market";

export function findMarket(code: string | null | undefined) {
  return markets.find((market) => market.code === code) ?? defaultMarket;
}

export function formatMarketPrice(tzs: number, market: Market) {
  const value = tzs / market.rate;
  return (
    new Intl.NumberFormat(market.locale, {
      minimumFractionDigits: market.decimals,
      maximumFractionDigits: market.decimals,
    }).format(value) +
    " " +
    market.currency
  );
}

export function marketPayments(market: Market) {
  return market.payments.map((id) => paymentProviders[id]);
}
