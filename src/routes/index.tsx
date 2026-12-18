import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { servicesQuery, orderStatsQuery } from "@/lib/queries";
import { head, categories, type Service } from "@/lib/marketplace";
import { ServiceCard } from "@/components/marketplace/service-card";
import { ProductArt, BrandLogo } from "@/components/marketplace/product-art";
import { HeroVisual } from "@/components/marketplace/hero-visual";
import { MarketSelector, CountryFlagNetwork } from "@/components/marketplace/country-selector";
import { PaymentMethodLogos } from "@/components/marketplace/payment-logos";
import { useMarket } from "@/components/marketplace/market-provider";
import { ScanReveal } from "@/components/marketplace/scan-reveal";
import { SocialProof } from "@/components/marketplace/social-proof";
import { PageError, PageNotFound } from "@/components/marketplace/route-state";

export const Route = createFileRoute("/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(servicesQuery),
      context.queryClient.ensureQueryData(orderStatsQuery),
    ]),
  head: () =>
    head(
      "Your GSM Services. Faster.",
      "TECHFIXUNLOCKER HUB: mobile unlocking, IMEI services, GSM tools, software licenses, tool rentals and firmware.",
    ),
  component: Home,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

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

function AnimatedLine({
  text,
  offset,
  reduced,
}: {
  text: string;
  offset: number;
  reduced: boolean;
}) {
  const words = text.split(" ");
  return (
    <span className="headline-line" aria-hidden="true">
      {words.map((word, wordIndex) => (
        <motion.span
          className="headline-word"
          key={`${word}-${wordIndex}`}
          initial={reduced ? false : { opacity: 0, y: 18, rotateX: -38 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{
            duration: 0.5,
            delay: reduced ? 0 : offset + wordIndex * 0.07,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

function RevealSection({ children, className }: { children: ReactNode; className: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.section
      className={className}
      initial={reduced ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.section>
  );
}

function Home() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const { data: orderStats } = useSuspenseQuery(orderStatsQuery);
  const { market, selectMarket } = useMarket();
  const reduced = useReducedMotion() ?? false;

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
      <section className="hero">
        <div className="container hero-layout">
          <motion.div
            className="hero-content"
            initial={reduced ? false : { opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
          >
            <h1 aria-label="GSM server to order your services online">
              <AnimatedLine text="GSM server to order" offset={0.16} reduced={reduced} />
              <em>
                <AnimatedLine text="your services online" offset={0.4} reduced={reduced} />
              </em>
            </h1>
            <motion.p
              className="hero-copy"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.72, duration: 0.55 }}
            >
              TECHFIXUNLOCKER HUB — Your trusted GSM service marketplace. Access professional
              unlocking services, credits, tool rentals, and more.
            </motion.p>
            <motion.div
              className="hero-buttons"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.84, type: "spring", stiffness: 180, damping: 18 }}
            >
              <Button asChild className="gold-button">
                <Link to="/register">
                  Create my free account
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild className="outline-dark">
                <Link to="/services">Browse services</Link>
              </Button>
            </motion.div>
            <motion.div
              className="hero-payments"
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.98, duration: 0.55 }}
            >
              <div className="hero-payments-top">
                <MarketSelector />
                <PaymentMethodLogos market={market} />
              </div>
              <CountryFlagNetwork selected={market} onSelect={selectMarket} />
            </motion.div>
          </motion.div>
          <HeroVisual services={heroServices} />
        </div>
      </section>

      <SocialProof />

      <div className="home-catalogue">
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
          <div className="picks-grid">
            {PICK_GROUPS.map((pick) => {
              const items = available.filter((service) => service.is_pick === pick.id).slice(0, 3);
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
                            <ProductArt brand={item.brand} />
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

        <ScanReveal className="container section pt-0" delay={80}>
          <div className="section-head">
            <div>
              <p className="section-eyebrow">TRUSTED BY GSM PROFESSIONALS</p>
              <h2>Most ordered services</h2>
            </div>
            <Link className="text-link" to="/services" search={{ sort: "popular" }}>
              Browse all
              <ArrowRight />
            </Link>
          </div>
          <div className="product-grid">
            {popular.map((service, index) => (
              <ServiceCard
                market={market}
                key={service.id}
                service={service}
                ranking
                rank={index + 1}
                index={index}
              />
            ))}
          </div>
        </ScanReveal>
      </div>

      <RevealSection className="category-band section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="section-eyebrow">A SOLUTION FOR EVERY JOB</p>
              <h2>Choose your service type</h2>
            </div>
            <Link className="text-link" to="/services">
              All categories
              <ArrowRight />
            </Link>
          </div>
          <div className="category-grid">
            {categories.map((category) => (
              <motion.div key={category.id} {...(reduced ? {} : { whileHover: { y: -4 } })}>
                <Link to="/services" search={{ category: category.id }} className="category-item">
                  <div className="category-media" aria-hidden="true">
                    <div className="category-fan">
                      {available
                        .filter((service) => service.category === category.id)
                        .slice(0, 3)
                        .map((service) => (
                          <span className="category-thumb" key={service.id}>
                            <BrandLogo brand={service.brand} />
                          </span>
                        ))}
                    </div>
                  </div>
                  <div className="category-body">
                    <span className="category-name">{category.name}</span>
                    <span className="category-desc">{category.description}</span>
                    <span className="category-go">
                      Explore <ArrowRight size={13} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </RevealSection>

      <ScanReveal className="container section" delay={40}>
        <div className="section-head">
          <div>
            <p className="section-eyebrow">STAY ONE STEP AHEAD</p>
            <h2>Latest services</h2>
          </div>
          <Link className="text-link" to="/services">
            View all
            <ArrowRight />
          </Link>
        </div>
        <div className="product-grid">
          {latest.map((service, index) => (
            <ServiceCard market={market} key={service.id} service={service} index={index} />
          ))}
        </div>
      </ScanReveal>

      <RevealSection className="container pb-10">
        <div className="notice flex flex-wrap items-center justify-between gap-4">
          <span className="flex items-center gap-3">
            <CheckCircle2 size={20} />
            <span>
              <strong>SMART GSM SOLUTIONS. FAST RESULTS.</strong>
              <br />
              The right tools, backed by people who understand your work.
            </span>
          </span>
          <Button asChild size="sm" className="gold-button">
            <Link to="/support">
              Talk to our team
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </RevealSection>
    </>
  );
}
