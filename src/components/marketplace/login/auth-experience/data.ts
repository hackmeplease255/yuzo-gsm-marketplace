export type CountryDialOption = {
  iso: string;
  name: string;
  dial: string;
  flag: string;
  placeholder: string;
  /** Optional local-number rule for markets with a fixed mobile length. */
  localPattern?: RegExp;
  localError?: string;
};

/**
 * Dialing options follow the same markets the storefront serves and whose flag
 * assets already live in /public/flags. Tanzania (+255) is the default.
 */
export const COUNTRY_DIAL_OPTIONS: CountryDialOption[] = [
  {
    iso: "tz",
    name: "Tanzania",
    dial: "+255",
    flag: "/flags/tz.svg",
    placeholder: "712 345 678",
    localPattern: /^[67]\d{8}$/,
    localError: "Enter a valid Tanzanian number, for example 712 345 678.",
  },
  { iso: "ke", name: "Kenya", dial: "+254", flag: "/flags/ke.svg", placeholder: "712 345 678" },
  { iso: "ug", name: "Uganda", dial: "+256", flag: "/flags/ug.svg", placeholder: "772 345 678" },
  { iso: "rw", name: "Rwanda", dial: "+250", flag: "/flags/rw.svg", placeholder: "788 123 456" },
  { iso: "bi", name: "Burundi", dial: "+257", flag: "/flags/bi.svg", placeholder: "79 123 456" },
  { iso: "zm", name: "Zambia", dial: "+260", flag: "/flags/zm.svg", placeholder: "97 123 4567" },
  { iso: "mw", name: "Malawi", dial: "+265", flag: "/flags/mw.svg", placeholder: "991 234 567" },
  {
    iso: "mz",
    name: "Mozambique",
    dial: "+258",
    flag: "/flags/mz.svg",
    placeholder: "84 123 4567",
  },
  {
    iso: "cd",
    name: "DR Congo",
    dial: "+243",
    flag: "/flags/cd.svg",
    placeholder: "991 234 567",
  },
  {
    iso: "zw",
    name: "Zimbabwe",
    dial: "+263",
    flag: "/flags/zw.svg",
    placeholder: "71 234 5678",
  },
  { iso: "ng", name: "Nigeria", dial: "+234", flag: "/flags/ng.svg", placeholder: "801 234 5678" },
  { iso: "gh", name: "Ghana", dial: "+233", flag: "/flags/gh.svg", placeholder: "24 123 4567" },
];

export const DEFAULT_COUNTRY_ISO = "tz";

/**
 * Wallet settlement is always TZS; the profile currency preference currently
 * supports TZS and USD (see src/routes/_authenticated/profile.tsx).
 */
export const WALLET_CURRENCY_OPTIONS = [
  { code: "TZS", label: "TZS — Tanzanian Shilling" },
  { code: "USD", label: "USD — US Dollar" },
] as const;

export const DEFAULT_WALLET_CURRENCY = "TZS";

export function findCountry(iso: string) {
  return (
    COUNTRY_DIAL_OPTIONS.find((country) => country.iso === iso) ?? COUNTRY_DIAL_OPTIONS[0]!
  );
}
