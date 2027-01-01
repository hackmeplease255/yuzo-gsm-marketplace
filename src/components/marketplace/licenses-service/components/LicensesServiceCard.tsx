import type { MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck } from "lucide-react";
import { ProductArt } from "@/components/marketplace/other-features/product-art";
import {
  shouldOpenQuickOrder,
  useQuickOrder,
} from "@/components/marketplace/home-page/quick-order";
import { isVerifiedService } from "@/lib/marketplace";
import { formatMarketPrice } from "@/lib/markets";
import { deliveryBars, splitPriceLabel } from "../licenses-service.logic";
import type { LicensesServiceCardProps } from "../licenses-service.types";
import styles from "../styles/LicensesServicePage.module.css";

/**
 * Compact horizontal service card. Every viewport opens the shared Quick Order
 * flow, shown as a modal on desktop and a bottom sheet on smaller screens.
 */
export function LicensesServiceCard({ service, market }: LicensesServiceCardProps) {
  const { openQuickOrder } = useQuickOrder();
  const verified = isVerifiedService(service);
  const bars = deliveryBars(service.delivery_time);
  const price = formatMarketPrice(service.price, market);
  const { amount, currency } = splitPriceLabel(price);

  function handleCardClick(event: MouseEvent<HTMLElement>) {
    if (!shouldOpenQuickOrder(event, true)) return;
    event.preventDefault();
    openQuickOrder(service);
  }

  return (
    <article
      className={`${styles["card"]}${service.available ? "" : ` ${styles["cardUnavailable"]}`}`}
    >
      <Link
        to="/services/$slug"
        params={{ slug: service.slug }}
        className={styles["cardLink"]}
        onClick={handleCardClick}
        aria-label={`${service.name}${service.available ? "" : " (unavailable)"} — open quick order`}
        data-service-slug={service.slug}
      >
        <div className={styles["thumb"]} aria-hidden="true">
          <ProductArt brand={service.brand} artworkUrl={service.artwork_url ?? undefined} brandLogoUrl={service.brand_logo_url ?? undefined} />
        </div>

        <div className={styles["cardBody"]}>
          <h3 className={styles["cardName"]} title={service.name}>
            <span className={styles["cardNameText"]}>{service.name}</span>
            {verified && (
              <BadgeCheck
                className={styles["verified"]}
                size={15}
                aria-label="Verified service"
              />
            )}
          </h3>

          {service.description && <p className={styles["cardDesc"]}>{service.description}</p>}

          <div className={styles["cardFoot"]}>
            <span className={styles["delivery"]}>
              <span className={styles["bars"]} aria-hidden="true">
                {[1, 2, 3, 4].map((bar) => (
                  <i
                    key={bar}
                    className={bar <= bars ? styles["barOn"] : styles["barOff"]}
                  />
                ))}
              </span>
              <span className={styles["deliveryText"]}>{service.delivery_time}</span>
            </span>

            <span
              className={
                service.available ? styles["statusOn"] : styles["statusOff"]
              }
              title={service.available ? "Available now" : "Currently unavailable"}
            >
              <i aria-hidden="true" />
              <span className={styles["statusText"]}>
                {service.available ? "Available" : "Unavailable"}
              </span>
            </span>

            <span className={styles["leader"]} aria-hidden="true" />

            <span className={styles["price"]}>
              <strong>{amount}</strong>
              {currency && <small>{currency}</small>}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
