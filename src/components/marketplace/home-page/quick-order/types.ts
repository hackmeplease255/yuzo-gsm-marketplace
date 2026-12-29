import type { Service } from "@/lib/marketplace";

/** Field keys accepted by the existing place_order database function. */
export type QuickOrderFieldId = "imei" | "note";

/** One input the selected service needs before the order can be placed. */
export type QuickOrderField = {
  id: QuickOrderFieldId;
  label: string;
  placeholder: string;
  /** Short helper line shown under the input. Empty string hides it. */
  hint: string;
  required: boolean;
  minLength: number;
  maxLength: number;
  multiline: boolean;
  inputMode: "numeric" | "text";
  autoComplete: string;
};

export type QuickOrderMetaItem = {
  label: string;
  value: string;
};

/** Everything the modal renders about one service, derived from real data. */
export type QuickOrderSpec = {
  fields: QuickOrderField[];
  /** Compact line shown on the Service description card. */
  summary: string;
  meta: QuickOrderMetaItem[];
};

/** Values the form sends to the existing placeOrder server function. */
export type QuickOrderFormValues = {
  imei: string;
  note: string;
};

/** State shared by the provider, the modal and every product card. */
export type QuickOrderContextValue = {
  service: Service | null;
  openQuickOrder: (service: Service) => void;
  closeQuickOrder: () => void;
};
