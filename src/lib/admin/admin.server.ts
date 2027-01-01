import {
  DEFAULT_MAINTENANCE_STATE,
  normalizeMaintenanceState,
  type MaintenanceState,
} from "../maintenance";

export type PublicBranding = {
  logoUrl: string;
  compactLogoUrl: string;
  faviconUrl: string;
  authArtworkUrl: string;
};

export const DEFAULT_PUBLIC_BRANDING: PublicBranding = {
  logoUrl: "",
  compactLogoUrl: "",
  faviconUrl: "",
  authArtworkUrl: "",
};

function publicRestHeaders(key: string): Record<string, string> {
  return {
    apikey: key,
    ...(key.startsWith("sb_") ? {} : { Authorization: `Bearer ${key}` }),
    "content-type": "application/json",
  };
}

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
        headers: publicRestHeaders(key),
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

function brandingString(value: unknown): string {
  return typeof value === "string" && /^(https?:\/\/[^\s/\\]|\/[^\s/\\])/i.test(value) ? value : "";
}

/**
 * Public branding for the storefront. Falls back to bundled assets until
 * deploy/admin-upgrade.sql has created the branding table and RPC.
 */
export async function readPublicBranding(timeoutMs = 3500): Promise<PublicBranding> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return DEFAULT_PUBLIC_BRANDING;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${url}/rest/v1/rpc/get_public_branding`, {
        method: "POST",
        headers: publicRestHeaders(key),
        body: "{}",
        signal: controller.signal,
      });
      if (!res.ok) return DEFAULT_PUBLIC_BRANDING;
      const raw = (await res.json()) as Record<string, unknown> | null;
      return {
        logoUrl: brandingString(raw?.["logo_url"]),
        compactLogoUrl: brandingString(raw?.["compact_logo_url"]),
        faviconUrl: brandingString(raw?.["favicon_url"]),
        authArtworkUrl: brandingString(raw?.["auth_artwork_url"]),
      };
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return DEFAULT_PUBLIC_BRANDING;
  }
}
