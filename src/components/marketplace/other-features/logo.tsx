import { useBranding } from "./branding";

const BRAND_ICON = "/brand/techfix-icon.png";

/**
 * Owner-supplied TECHFIX UNLOCKER HUB identity. Administrators can publish a
 * custom logo from Admin -> Branding; when set it replaces the bundled mark,
 * otherwise the bundled stacked wordmark is used.
 */
export function Logo({ compact = false, mono = false }: { compact?: boolean; mono?: boolean }) {
  const branding = useBranding();
  const custom = compact ? branding.compactLogoUrl || branding.logoUrl : branding.logoUrl;

  if (custom && !mono) {
    return (
      <span
        className={`techfix-logo tfx-logo tfx-logo--custom${compact ? " tfx-logo--compact" : ""}`}
        role="img"
        aria-label="TECHFIX UNLOCKER HUB — Device Repair & Software Solutions"
      >
        <img
          className="tfx-logo__custom-img"
          src={custom}
          alt=""
          draggable={false}
          aria-hidden="true"
        />
      </span>
    );
  }

  return (
    <span
      className={`techfix-logo tfx-logo${compact ? " tfx-logo--compact" : ""}${mono ? " tfx-logo--mono" : ""}`}
      role="img"
      aria-label="TECHFIX UNLOCKER HUB — Device Repair & Software Solutions"
    >
      <img
        className="tfx-logo__mark"
        src={BRAND_ICON}
        alt=""
        width={64}
        height={64}
        draggable={false}
        aria-hidden="true"
      />
      {!compact && (
        <span className="tfx-logo__wordmark" aria-hidden="true">
          <span className="tfx-logo__row tfx-logo__row--top">
            <span className="tfx-logo__tech">TECHFIX</span>
            <span className="tfx-logo__pill tfx-logo__pill--unlocker">UNLOCKER</span>
          </span>
          <span className="tfx-logo__row tfx-logo__row--bottom">
            <span className="tfx-logo__pill tfx-logo__pill--hub">HUB</span>
            <span className="tfx-logo__tagline">DEVICE REPAIR &amp; SOFTWARE SOLUTIONS</span>
          </span>
        </span>
      )}
    </span>
  );
}
