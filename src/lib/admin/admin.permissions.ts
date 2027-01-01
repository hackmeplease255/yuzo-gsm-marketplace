import type { SupabaseClient } from "@supabase/supabase-js";

/** The generated Database types predate the admin console additions. */
export function loose(client: unknown): SupabaseClient {
  return client as SupabaseClient;
}

export type AdminAuthContext = { supabase: unknown; userId: string };

export type AdminCapabilities = {
  upgrade: boolean;
  assetsBucket: boolean;
  suspension: boolean;
  profileEditing: boolean;
  walletAdjustments: boolean;
  manualRefunds: boolean;
  branding: boolean;
  serviceArchive: boolean;
  serviceArtwork: boolean;
};

export const NO_ADMIN_CAPABILITIES: AdminCapabilities = {
  upgrade: false,
  assetsBucket: false,
  suspension: false,
  profileEditing: false,
  walletAdjustments: false,
  manualRefunds: false,
  branding: false,
  serviceArchive: false,
  serviceArtwork: false,
};

/**
 * Server-side administrator check. PostgreSQL RLS and every admin RPC repeat
 * this check, so a non-admin session cannot write even if this is bypassed.
 */
export async function assertAdmin(context: AdminAuthContext): Promise<void> {
  const role = await loose(context.supabase).rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (role.error || role.data !== true) throw new Error("Administrator access required");
}

export function parseCapabilities(raw: unknown): AdminCapabilities {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const flag = (key: string) => source[key] === true;
  return {
    upgrade: flag("upgrade"),
    assetsBucket: flag("assets_bucket"),
    suspension: flag("suspension"),
    profileEditing: flag("profile_editing"),
    walletAdjustments: flag("wallet_adjustments"),
    manualRefunds: flag("manual_refunds"),
    branding: flag("branding"),
    serviceArchive: flag("service_archive"),
    serviceArtwork: flag("service_artwork"),
  };
}

/** Reads the upgrade capability marker; false until deploy/admin-upgrade.sql ran. */
export async function readCapabilities(context: AdminAuthContext): Promise<AdminCapabilities> {
  const res = await loose(context.supabase).rpc("admin_get_capabilities");
  if (res.error) return NO_ADMIN_CAPABILITIES;
  return parseCapabilities(res.data);
}

/** Requires the upgraded RPC/schema before a new financial or account action runs. */
export async function requireCapability(
  context: AdminAuthContext,
  key: keyof Omit<AdminCapabilities, "upgrade" | "assetsBucket">,
): Promise<AdminCapabilities> {
  const capabilities = await readCapabilities(context);
  if (!capabilities.upgrade || !capabilities[key]) {
    throw new Error(
      "This feature requires the administrator database upgrade (deploy/admin-upgrade.sql). No changes were made.",
    );
  }
  return capabilities;
}
