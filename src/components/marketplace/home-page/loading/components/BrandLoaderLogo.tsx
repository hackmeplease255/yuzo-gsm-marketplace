import { Logo } from "@/components/marketplace/other-features/logo";

/** The opaque brand lockup shown at the center of the loading glass layer. */
export function BrandLoaderLogo() {
  return (
    <div className="tf-loading__brand" role="img" aria-label="TECHFIX UNLOCKER HUB">
      <span className="tf-loading__brand-halo" aria-hidden="true" />
      <Logo />
    </div>
  );
}
