export type MaintenanceState = {
  enabled: boolean;
  message: string;
  updated_at: string;
};

export const MAINTENANCE_HEADING = "SYSTEM IS CURRENTLY UNDER MAINTENANCE";
export const MAINTENANCE_TEXT =
  "Our system is temporarily undergoing maintenance to improve your experience. Please try again in a few minutes.";
export const MAINTENANCE_HOME_LABEL = "RETURN TO HOME PAGE";
export const MAINTENANCE_BLOCKED_MESSAGE =
  "Our system is temporarily undergoing maintenance. Please try again in a few minutes.";

export const DEFAULT_MAINTENANCE_STATE: MaintenanceState = {
  enabled: false,
  message: "",
  updated_at: "",
};

/** Coerce the JSON returned by get_maintenance_status / admin_set_maintenance. */
export function normalizeMaintenanceState(raw: unknown): MaintenanceState {
  const value = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const message = typeof value["message"] === "string" ? value["message"].slice(0, 500) : "";
  const updatedAt = typeof value["updated_at"] === "string" ? value["updated_at"] : "";
  return {
    enabled: value["enabled"] === true,
    message,
    updated_at: updatedAt,
  };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
