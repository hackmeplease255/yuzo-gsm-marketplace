import { createContext, useContext, type ReactNode } from "react";
import type { PublicBranding } from "@/lib/admin/admin.server";

const FALLBACK: PublicBranding = {
  logoUrl: "",
  compactLogoUrl: "",
  faviconUrl: "",
  authArtworkUrl: "",
};

const BrandingContext = createContext<PublicBranding>(FALLBACK);

export function BrandingProvider({
  value,
  children,
}: {
  value: PublicBranding | null | undefined;
  children: ReactNode;
}) {
  return <BrandingContext.Provider value={value ?? FALLBACK}>{children}</BrandingContext.Provider>;
}

/** Public, admin-managed branding. Empty strings mean "use bundled default". */
export function useBranding(): PublicBranding {
  return useContext(BrandingContext);
}
