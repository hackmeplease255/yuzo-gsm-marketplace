/** Types owned by the universal service detail page feature. */

export type ServicePageTab = "overview" | "features" | "brands";

export type ServiceResourceKind = "download" | "account" | "link";

export type ServiceResource = {
  label: string;
  href: string;
  kind?: ServiceResourceKind;
};

export type ToolProfile = {
  key: string;
  name: string;
  /** Short description shown in the right sidebar tool card. */
  summary: string;
  /** Overview tab paragraph. */
  overview: string;
  features: string[];
  brands: string[];
  resources: ServiceResource[];
  /** Optional custom link label for the "View all offers" link. */
  offerLabel?: string;
  /** Optional search term used for the "View all offers" link. */
  searchTerm?: string;
};

export type ServicePageFieldId =
  | "imei"
  | "email"
  | "username"
  | "deviceModel"
  | "preferredTime"
  | "softwareVersion"
  | "note";

export type ServicePageField = {
  id: ServicePageFieldId;
  label: string;
  placeholder: string;
  hint: string;
  required: boolean;
  minLength: number;
  maxLength: number;
  multiline: boolean;
  inputMode: "numeric" | "text";
  autoComplete: string;
};

export type ServicePageSpec = {
  fields: ServicePageField[];
  summary: string;
};

export type ServicePageFormValues = {
  imei: string;
  note: string;
  email?: string;
  username?: string;
  deviceModel?: string;
  preferredTime?: string;
  softwareVersion?: string;
};

export type ServiceHighlight = {
  label: string;
  value: string;
};
