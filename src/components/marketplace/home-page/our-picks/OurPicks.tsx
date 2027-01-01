import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { Service } from "@/lib/marketplace";
import type { Market } from "@/lib/markets";
import { ServiceCard } from "@/components/marketplace/other-features/service-card";
import { ProductArt } from "@/components/marketplace/other-features/product-art";
import { ScanReveal } from "@/components/marketplace/other-features/scan-reveal";
import styles from "./OurPicks.module.css";

/**
 * Featured group presentation. Products themselves always come from the live
 * catalogue (services.is_pick), never from hardcoded lists. Admins assign a
 * service to a group, set its rank and toggle availability in Administration.
 */
const PICK_GROUPS = [
  {
    id: "unlocktool",
    kicker: "LICENSES & RENEWALS",
    title: "UNLOCK",
    accent: "TOOL",
    subtitle: "Official licenses & renewals",
    brand: "UnlockTool",
  },
  {
    id: "chimera",
    kicker: "PRO GSM SOLUTIONS",
    title: "CHIMERA",
    accent: "",
    subtitle: "Professional GSM solutions",
    brand: "Chimera",
  },
  {
    id: "rental",
    kicker: "À LOUER · TOOL RENTAL",
    title: "TOOL",
    accent: "RENTAL",
    subtitle: "The tools you need, on demand",
    brand: "TSM",
  },
] as const;

/** Promo chips derived from the real products in a group (months, hours, instant). */
function promoBadges(items: Service[]) {
  const labels: string[] = [];
  for (const item of items) {
    const match = item.name.match(/(\d+)\s*(months?|hours?|years?|days?)/i);
    if (match) {
      const amount = match[1]!;
      const unit = match[2]!.toLowerCase();
      const label = unit.startsWith("month")
        ? `${amount} MONTHS`
        : unit.startsWith("year")
          ? `${amount} YEAR`
          : unit.startsWith("hour")
            ? `${amount} H`
            : `${amount} DAYS`;
      if (!labels.includes(label)) labels.push(label);
    }
  }
  if (items.some((item) => item.delivery_time.toLowerCase().includes("instant"))) {
    labels.push("INSTANT");
  }
  return labels.slice(0, 4);
}

export function OurPicks({ services, market }: { services: Service[]; market: Market }) {
  const reduced = useReducedMotion();

  return (
    <ScanReveal className="container section">
      <div className="section-head">
        <div>
          <p className="section-eyebrow">EXPLORE OUR SERVICES</p>
          <h2>Our picks</h2>
        </div>
        <Link className="text-link" to="/services">
          Browse services
          <ArrowRight />
        </Link>
      </div>
      <div className={`picks-grid ${styles["grid"]}`}>
        {PICK_GROUPS.map((pick) => {
          const items = services
            .filter((service) => service.is_pick === pick.id)
            .slice(0, 3);
          if (items.length === 0) return null;
          const badges = promoBadges(items);
          return (
            <motion.article
              className={`pick-card pick-card-${pick.id}`}
              key={pick.id}
              {...(reduced ? {} : { whileHover: { y: -4 } })}
            >
              <div className={`pick-banner pick-banner-${pick.id}`}>
                <span className="pick-banner-circuit" aria-hidden="true" />
                <div className="pick-banner-art" aria-hidden="true">
                  {pick.id === "rental" ? (
                    items.map((item) => (
                      <span className="pick-banner-tile" key={item.id}>
                        <ProductArt brand={item.brand} artworkUrl={item.artwork_url ?? undefined} brandLogoUrl={item.brand_logo_url ?? undefined} />
                      </span>
                    ))
                  ) : (
                    <ProductArt brand={pick.brand} />
                  )}
                </div>
                <div className="pick-banner-copy">
                  <span className="pick-kicker">{pick.kicker}</span>
                  <h3>
                    {pick.title} {pick.accent && <span>{pick.accent}</span>}
                  </h3>
                  <p>{pick.subtitle}</p>
                  {badges.length > 0 && (
                    <div className="pick-badges">
                      {badges.map((badge) => (
                        <span key={badge}>{badge}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="pick-rows">
                {items.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    market={market}
                    variant="compact"
                  />
                ))}
              </div>
            </motion.article>
          );
        })}
      </div>
    </ScanReveal>
  );
}
