import {
  DEFAULT_MAINTENANCE_STATE,
  normalizeMaintenanceState,
  type MaintenanceState,
} from "./maintenance";

/**
 * Reads the global maintenance switch with the public Supabase key.
 * Safe for request middleware, the root loader and public server functions.
 * Any transport/configuration problem fails open so the site is not taken
 * down by a monitoring or network hiccup.
 */
export async function readMaintenanceState(timeoutMs = 3500): Promise<MaintenanceState> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return DEFAULT_MAINTENANCE_STATE;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${url}/rest/v1/rpc/get_maintenance_status`, {
        method: "POST",
        headers: {
          apikey: key,
          ...(key.startsWith("sb_") ? {} : { Authorization: `Bearer ${key}` }),
          "content-type": "application/json",
        },
        body: "{}",
        signal: controller.signal,
      });
      if (!res.ok) return DEFAULT_MAINTENANCE_STATE;
      return normalizeMaintenanceState(await res.json());
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return DEFAULT_MAINTENANCE_STATE;
  }
}
