import type { MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { BadgeCheck } from "lucide-react";
import {
  money,
  categoryLabel,
  isFreshService,
  isVerifiedService,
  type Service,
} from "@/lib/marketplace";
import { formatMarketPrice, type Market } from "@/lib/markets";
import { ProductArt } from "./product-art";
import { DeliveryTag } from "./delivery-tag";
import {
  shouldOpenQuickOrder,
  useQuickOrder,
} from "@/components/marketplace/home-page/quick-order";

type ServiceCardProps = {
  service: Service;
  /** Show a ranking badge. Pass a number to use dynamic ranking, or true for service.rank. */
  ranking?: boolean;
  /** Dynamic rank position (1-based). Falls back to service.rank when omitted. */
  rank?: number;
  currency?: string;
  market?: Market;
  index?: number;
  /** grid = standard product card, compact = horizontal row for featured groups. */
  variant?: "grid" | "compact";
};

export function ServiceCard({
  service,
  ranking = false,
  rank,
  currency = "TZS",
  market,
  index = 0,
  variant = "grid",
}: ServiceCardProps) {
  const reduced = useReducedMotion();
  const verified = isVerifiedService(service);
  const showNew = isFreshService(service);
  const price = market ? formatMarketPrice(service.price, market) : money(service.price, currency);
  const categoryName = categoryLabel(service.category);
  const { openQuickOrder } = useQuickOrder();
  const handleCardClick = (event: MouseEvent<HTMLElement>) => {
    if (!shouldOpenQuickOrder(event)) return;
    event.preventDefault();
    openQuickOrder(service);
  };

  if (variant === "compact") {
    return (
      <Link
        to="/services/$slug"
        params={{ slug: service.slug }}
        className={`pick-row service-compact${service.available ? "" : " is-unavailable"}`}
        onClick={handleCardClick}
        aria-label={`${service.name}${service.available ? "" : " (unavailable)"}`}
      >
        <ProductArt
          brand={service.brand}
          small
          artworkUrl={service.artwork_url ?? undefined}
          brandLogoUrl={service.brand_logo_url ?? undefined}
        />
        <div className="pick-copy">
          <h4>
            <span>{service.name}</span>
            {verified && <BadgeCheck className="verified-mark" aria-label="Verified service" />}
          </h4>
          <div className="pick-row-details">
            <DeliveryTag time={service.delivery_time} />
            <i className="service-leader" aria-hidden="true" />
            <strong>{price}</strong>
          </div>
        </div>
      </Link>
    );
  }

  const rankValue = typeof rank === "number" ? rank : ranking ? service.rank : null;
  const showRank = typeof rankValue === "number" && rankValue > 0;

  return (
    <motion.article
      onClick={handleCardClick}
      className={`service-card${service.available ? "" : " is-unavailable"}`}
      initial={reduced ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.45,
        delay: reduced ? 0 : Math.min(index * 0.04, 0.24),
        ease: [0.16, 1, 0.3, 1],
      }}
      {...(reduced ? {} : { whileHover: { y: -6 } })}
    >
      <Link
        to="/services/$slug"
        params={{ slug: service.slug }}
        className="art-link"
        onClick={handleCardClick}
        aria-label={`${service.name}${service.available ? "" : " (unavailable)"}`}
      >
        <div className="service-media">
          <ProductArt
            brand={service.brand}
            artworkUrl={service.artwork_url ?? undefined}
            brandLogoUrl={service.brand_logo_url ?? undefined}
          />
        </div>
        {showRank && <span className={`rank${rankValue === 1 ? " first" : ""}`}>{rankValue}</span>}
        {showNew && <span className="new-badge">NEW</span>}
        {!service.available && <span className="soldout-badge">Unavailable</span>}
      </Link>
      <div className="service-body">
        <p className="service-category">{categoryName}</p>
        <Link
          to="/services/$slug"
          params={{ slug: service.slug }}
          className="service-title-link"
          onClick={handleCardClick}
        >
          <h3>
            <span>{service.name}</span>
            {verified && <BadgeCheck className="verified-mark" aria-label="Verified service" />}
          </h3>
        </Link>
        <div className="service-foot">
          <DeliveryTag time={service.delivery_time} />
          <i className="service-leader" aria-hidden="true" />
          <strong className="service-price">{price}</strong>
        </div>
      </div>
    </motion.article>
  );
}
