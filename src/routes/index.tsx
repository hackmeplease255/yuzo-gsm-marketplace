import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Smartphone,
  KeyRound,
  Layers,
  FolderDown,
  CheckCircle2,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { servicesQuery } from "@/lib/queries";
import { head, categories } from "@/lib/marketplace";
import { ServiceCard } from "@/components/marketplace/service-card";
import { ProductArt } from "@/components/marketplace/product-art";
import { BrandLogo } from "@/components/marketplace/product-art";
import { HeroVisual } from "@/components/marketplace/hero-visual";
import { MarketSelector, CountryFlagNetwork } from "@/components/marketplace/country-selector";
import { PaymentMethodLogos } from "@/components/marketplace/payment-logos";
import { useMarket } from "@/components/marketplace/market-provider";
import { formatMarketPrice } from "@/lib/markets";
import { ScanReveal } from "@/components/marketplace/scan-reveal";
import { DeliveryTag } from "@/components/marketplace/delivery-tag";
import { SocialProof } from "@/components/marketplace/social-proof";
import { PageError, PageNotFound } from "@/components/marketplace/route-state";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    head(
      "Your GSM Services. Faster.",
      "TECHFIXUNLOCKER HUB: mobile unlocking, IMEI services, GSM tools, software licenses, tool rentals and firmware.",
    ),
  component: Home,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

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
  const { market, selectMarket } = useMarket();
  const reduced = useReducedMotion() ?? false;
  const popular = services
    .filter((service) => service.rank)
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  const heroServices = popular.length >= 3 ? popular : services;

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
              TECHFIXUNLOCKER HUB — Your trusted GSM service marketplace. Access
              professional unlocking services, credits, tool rentals, and more.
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
            {[
              {
                id: "unlocktool",
                name: "UNLOCK",
                accent: "TOOL",
                sub: "Licenses & renewals",
                brand: "UnlockTool",
              },
              {
                id: "chimera",
                name: "CHIMERA",
                accent: "",
                sub: "Professional GSM solutions",
                brand: "Chimera",
              },
              {
                id: "rental",
                name: "TOOL",
                accent: "RENTALS",
                sub: "The tools you need, on demand",
                brand: "TSM",
              },
            ].map((pick) => (
              <motion.article
                className="pick-card"
                key={pick.id}
                {...(reduced ? {} : { whileHover: { y: -6, rotateX: 1.5 } })}
              >
                <div className="pick-banner">
                  <ProductArt brand={pick.brand} />
                  <div>
                    <h3>
                      {pick.name} <span>{pick.accent}</span>
                    </h3>
                    <p>{pick.sub}</p>
                  </div>
                </div>
                {services
                  .filter((service) => service.is_pick === pick.id)
                  .slice(0, 3)
                  .map((service) => (
                    <Link
                      to="/services/$slug"
                      params={{ slug: service.slug }}
                      key={service.id}
                      className="pick-row"
                    >
                      <ProductArt brand={service.brand} small />
                      <div>
                        <h4>{service.name}</h4>
                        <div className="pick-row-details">
                          <DeliveryTag time={service.delivery_time} />
                          <i className="service-leader" aria-hidden="true" />
                          <strong>{formatMarketPrice(service.price, market)}</strong>
                        </div>
                      </div>
                    </Link>
                  ))}
              </motion.article>
            ))}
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
              <ServiceCard market={market} key={service.id} service={service} ranking index={index} />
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
          </div>
          <div className="category-grid">
            {categories.map((category) => (
              <motion.div key={category.id} {...(reduced ? {} : { whileHover: { y: -4 } })}>
                <Link to="/services" search={{ category: category.id }} className="category-item">
                  <div className="category-media" aria-hidden="true">
                    <div className="category-fan">
                      {services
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
                    <span className="category-go">Explore <ArrowRight size={13} aria-hidden="true" /></span>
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
          {services
            .filter((service) => service.is_new)
            .slice(0, 8)
            .map((service, index) => (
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
