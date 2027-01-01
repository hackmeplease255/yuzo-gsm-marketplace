import { Image, Palette, ShieldCheck } from "lucide-react";
import type { AdminSectionProps } from "../../types";
import { SectionHeading, formatDateTime } from "../../components/primitives";
import { BrandingForm } from "../../forms/BrandingForm";

export function BrandingSection({ data, refresh }: AdminSectionProps) {
  const branding = data.branding;
  const configured = [
    branding.logoUrl,
    branding.compactLogoUrl,
    branding.faviconUrl,
    branding.adminLogoUrl,
    branding.authArtworkUrl,
  ].filter(Boolean).length;

  return (
    <div className="adm-section">
      <SectionHeading
        title="Website branding &amp; assets"
        description="Manage the website logo, compact logo, favicon, admin logo and customer login artwork without editing source code."
        actions={
          <span className="adm-counter">
            <Palette aria-hidden="true" /> {configured} custom asset{configured === 1 ? "" : "s"}
          </span>
        }
      />

      <div className="adm-mini-stats">
        <div className="adm-mini-stat adm-tone-blue">
          <span>
            <Image aria-hidden="true" /> Custom assets configured
          </span>
          <strong>{configured} / 5</strong>
          <em>Unset slots use the bundled defaults</em>
        </div>
        <div className="adm-mini-stat adm-tone-green">
          <span>
            <Palette aria-hidden="true" /> Main storefront logo
          </span>
          <strong>{branding.logoUrl ? "Custom" : "Default"}</strong>
          <em>
            {branding.logoUrl ? "Published to storefront header" : "Bundled TECHFIX logo in use"}
          </em>
        </div>
        <div className="adm-mini-stat adm-tone-gold">
          <span>
            <ShieldCheck aria-hidden="true" /> Branding storage
          </span>
          <strong>{data.capabilities.assetsBucket ? "Ready" : "Unavailable"}</strong>
          <em>
            {data.capabilities.assetsBucket
              ? "Admin-only writes enabled"
              : "Run deploy/admin-upgrade.sql"}
          </em>
        </div>
        <div className="adm-mini-stat adm-tone-purple">
          <span>
            <ShieldCheck aria-hidden="true" /> Last published
          </span>
          <strong>{branding.updatedAt ? formatDateTime(branding.updatedAt) : "Never"}</strong>
          <em>Every change is recorded in the audit log</em>
        </div>
      </div>

      <BrandingForm
        key={branding.updatedAt ?? "initial"}
        branding={branding}
        capabilities={data.capabilities}
        refresh={refresh}
      />

      <p className="adm-footnote">
        <ShieldCheck aria-hidden="true" /> Branding changes are enforced through server-side
        administrator checks and the branding database function. Public visitors only receive the
        safe public asset URLs; upload and write access stay restricted to administrators.
      </p>
    </div>
  );
}
