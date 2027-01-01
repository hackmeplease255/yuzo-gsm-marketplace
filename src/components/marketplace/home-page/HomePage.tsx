import { useSuspenseQuery } from "@tanstack/react-query";
import { servicesQuery, orderStatsQuery } from "@/lib/queries";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { ActivityNotification } from "@/components/marketplace/activity-notifications";
import { Hero } from "./hero";
import { OurPicks } from "./our-picks";
import { MostOrdered } from "./most-ordered";
import { Categories } from "./categories";
import { LatestServices } from "./latest-services";
import { SupportCta } from "./support-cta";
import styles from "./HomePage.module.css";

/**
 * Homepage composition: reads the live catalogue and order stats once, derives
 * the ranked rails, then hands each section its own slice of data.
 */
export function HomePage() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: orderStats } = useSuspenseQuery(orderStatsQuery);
  const { market } = useMarket();

  const available = services.filter((service) => service.available);

  // Most ordered: use real order counts when present, otherwise the configured
  // administrator ranking (services.rank). Never hardcode the order.
  const hasOrderData = available.some((service) => (orderStats[service.id] ?? 0) > 0);
  const popular = [...available]
    .sort((a, b) => {
      if (hasOrderData) {
        const diff = (orderStats[b.id] ?? 0) - (orderStats[a.id] ?? 0);
        if (diff !== 0) return diff;
      }
      const rankDiff = (a.rank ?? 999) - (b.rank ?? 999);
      if (rankDiff !== 0) return rankDiff;
      return Date.parse(b.created_at) - Date.parse(a.created_at) || a.name.localeCompare(b.name);
    })
    .slice(0, 8);

  const heroServices = popular.length >= 3 ? popular : available;
  // Open the deck on the UnlockTool rental when it is part of the featured set,
  // matching the previous hero's opening card. The order is real catalogue data.
  const heroDeck = (() => {
    const deck = heroServices.slice(0, 3);
    const opening = deck.findIndex((service) => service.slug === "unlocktool-rent-6h");
    if (opening > 0) return [deck[opening]!, ...deck.slice(0, opening), ...deck.slice(opening + 1)];
    return deck;
  })();

  // Latest: newest services by real creation date.
  const latest = [...available]
    .sort(
      (a, b) =>
        Date.parse(b.created_at) - Date.parse(a.created_at) ||
        Number(b.is_new) - Number(a.is_new) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 8);

  return (
    <>
      <Hero services={heroDeck} />

      <ActivityNotification services={available} />

      <div className={`home-catalogue ${styles["catalogue"]}`}>
        <OurPicks services={available} market={market} />
        <MostOrdered services={popular} market={market} />
      </div>

      <Categories services={available} />

      <LatestServices services={latest} market={market} />

      <SupportCta />
    </>
  );
}
