import type { CSSProperties } from "react";
import { brandImageSrc } from "@/components/marketplace/other-features/product-art";
import type { Service } from "@/lib/marketplace";
import { artworkTheme, servicePeriodLabel, serviceRibbon } from "./productArtwork.data";
import styles from "./ServiceDetailPage.module.css";

const cx = (...names: Array<string | false | null | undefined>) =>
  names
    .filter(Boolean)
    .map((name) => styles[name as string])
    .join(" ");

/**
 * Professional 3D-style product artwork for one service.
 *
 * It combines an authentic brand logo with a themed software package, a floating
 * activation card, a category ribbon and the real service period. Each tool has
 * its own colour theme, so different services get different artwork without
 * fake or redrawn logos.
 */
export function ProductArtwork({
  service,
  variant = "hero",
}: {
  service: Pick<Service, "brand" | "category" | "name" | "duration_hours"> & {
    artwork_url?: string | null;
    brand_logo_url?: string | null;
  };
  variant?: "hero" | "card";
}) {
  const theme = artworkTheme(service.brand);
  const src = service.brand_logo_url || brandImageSrc(service.brand);
  const ribbon = serviceRibbon(service.category);
  const period = servicePeriodLabel(service);

  const style = {
    "--art-from": theme.from,
    "--art-to": theme.to,
    "--art-accent": theme.accent,
    "--art-glow": theme.glow,
  } as CSSProperties;

  return (
    <div className={cx("artScene", variant === "card" && "artSceneCard")} style={style}>
      <span className={cx("artGlow")} aria-hidden="true" />
      <span className={cx("artCircuit")} aria-hidden="true" />
      <span className={cx("artShadow")} aria-hidden="true" />
      <div className={cx("artKit")}>
        <div className={cx("artBox")}>
          <div className={cx("artLid")} aria-hidden="true" />
          <div className={cx("artSpine")} aria-hidden="true">
            <span>{theme.mark}</span>
          </div>
          <div className={cx("artFace")}>
            <span className={cx("artGloss")} aria-hidden="true" />
            {service.artwork_url ? (
              <img
                className="art-custom-image"
                src={service.artwork_url}
                alt={`${service.name} artwork`}
                loading="lazy"
                decoding="async"
              />
            ) : src ? (
              <img src={src} alt={`${service.brand} logo`} loading="lazy" decoding="async" />
            ) : (
              <strong>{service.brand}</strong>
            )}
            <span className={cx("artRibbon")}>{ribbon}</span>
            {period && <span className={cx("artPeriod")}>{period}</span>}
          </div>
        </div>
        <div className={cx("artCard")} aria-hidden="true">
          <span className={cx("artCardChip")} />
          <span className={cx("artCardLabel")}>{theme.mark}</span>
          <span className={cx("artCardLine")} />
          <span className={cx("artCardLine", "artCardLineShort")} />
        </div>
      </div>
    </div>
  );
}

/** Backwards-compatible alias for older imports. */
export const ProductBox = ProductArtwork;
