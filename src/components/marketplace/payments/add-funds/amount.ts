/**
 * Pure validation and formatting helpers for the Add Balance flow. The limits
 * mirror the real backend rules: deposit_requests.amount is constrained to
 * 1,000–10,000,000 TZS and the Fimi Pay server function accepts whole TZS.
 */

export const MIN_DEPOSIT_TZS = 1000;
export const MAX_DEPOSIT_TZS = 10_000_000;

/**
 * Quick-select amounts matching the reference Add Balance screen. Every preset
 * is a round TZS amount inside the backend limits (1,000–10,000,000 TZS).
 */
export const TOP_UP_PRESETS = [3_500, 6_000, 10_000] as const;

export type AmountValidation = { ok: true; amount: number } | { ok: false; error: string };

/** Keeps digits only, trims leading zeros and caps the input length. */
export function sanitizeAmountInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  return digits.slice(0, 9);
}

export function parseAmountInput(raw: string): number | null {
  const clean = sanitizeAmountInput(raw);
  if (!clean) return null;
  const value = Number(clean);
  return Number.isFinite(value) ? value : null;
}

export function formatAmountInput(amount: number): string {
  return new Intl.NumberFormat("en-US").format(Math.max(0, Math.round(amount)));
}

export function validateDepositAmount(raw: string): AmountValidation {
  const clean = sanitizeAmountInput(raw);
  if (!clean) return { ok: false, error: "Enter the amount you want to add." };
  const amount = Number(clean);
  if (!Number.isInteger(amount)) {
    return { ok: false, error: "Enter a whole amount in TZS." };
  }
  if (amount < MIN_DEPOSIT_TZS) {
    return { ok: false, error: `Minimum deposit is ${formatAmountInput(MIN_DEPOSIT_TZS)} TZS.` };
  }
  if (amount > MAX_DEPOSIT_TZS) {
    return { ok: false, error: `Maximum deposit is ${formatAmountInput(MAX_DEPOSIT_TZS)} TZS.` };
  }
  return { ok: true, amount };
}

export type DepositSummary = {
  amount: number | null;
  available: number;
  balanceAfter: number | null;
  fee: number;
  total: number | null;
};

/**
 * Builds the payment summary. TECHFIX adds no deposit fee and the backend
 * credits the full amount, so fee is always zero and total equals the amount.
 * Any charge from Fimi Pay itself is disclosed separately at checkout.
 */
export function buildDepositSummary(raw: string, available: number): DepositSummary {
  const parsed = parseAmountInput(raw);
  const inRange =
    parsed !== null && parsed >= MIN_DEPOSIT_TZS && parsed <= MAX_DEPOSIT_TZS ? parsed : null;
  return {
    amount: parsed,
    available,
    balanceAfter: parsed !== null ? available + parsed : null,
    fee: 0,
    total: inRange,
  };
}

/**
 * Mirrors the server-side normalizeTzPhone rule: accepts 07XXXXXXXX,
 * 7XXXXXXXX, 255XXXXXXXXX, +255XXXXXXXXX and 00255XXXXXXXXX for Tanzanian
 * mobile numbers (Tigo/Vodacom/Airtel/Halotel ranges 6x/7x). Returns the
 * 255XXXXXXXXX form or null.
 */
export function normalizeTzPhoneInput(raw: string): string | null {
  let digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.startsWith("00255")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 10) digits = `255${digits.slice(1)}`;
  else if ((digits.startsWith("6") || digits.startsWith("7")) && digits.length === 9) {
    digits = `255${digits}`;
  }
  return /^255[67]\d{8}$/.test(digits) ? digits : null;
}

export const PHONE_VALIDATION_MESSAGE =
  "Enter a valid Tanzania mobile number, for example 0712 345 678 or +255 712 345 678.";

export type PhoneValidation =
  { ok: true; normalized: string; display: string } | { ok: false; error: string };

export function formatTzPhone(normalized: string): string {
  const match = /^255(\d{3})(\d{3})(\d{3})$/.exec(normalized);
  if (!match) return normalized;
  return `+255 ${match[1]} ${match[2]} ${match[3]}`;
}

export function validateMobileMoneyPhone(raw: string): PhoneValidation {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: "Enter the mobile money phone number." };
  const normalized = normalizeTzPhoneInput(trimmed);
  if (!normalized) return { ok: false, error: PHONE_VALIDATION_MESSAGE };
  return { ok: true, normalized, display: formatTzPhone(normalized) };
}
