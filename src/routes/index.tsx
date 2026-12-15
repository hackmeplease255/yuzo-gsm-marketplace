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
import { head, categories, money } from "@/lib/marketplace";
import { ServiceCard } from "@/components/marketplace/service-card";
import { ProductArt } from "@/components/marketplace/product-art";
import { BrandLogo } from "@/components/marketplace/product-art";
import { HeroVisual } from "@/components/marketplace/hero-visual";
import { CircuitBackground } from "@/components/marketplace/circuit-background";
import { ScanReveal } from "@/components/marketplace/scan-reveal";
import { DeliveryTag } from "@/components/marketplace/delivery-tag";
import { SocialProof } from "@/components/marketplace/social-proof";
import { PageError, PageNotFound } from "@/components/marketplace/route-state";
import "@/components/marketplace/hero-country-network.css";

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

const paymentFlags = [
  { name: "Tanzania", code: "tz", currency: "TZS" },
  { name: "Kenya", code: "ke", currency: "KES" },
  { name: "Uganda", code: "ug", currency: "UGX" },
  { name: "Rwanda", code: "rw", currency: "RWF" },
  { name: "Burundi", code: "bi", currency: "BIF" },
  { name: "Zambia", code: "zm", currency: "ZMW" },
  { name: "Malawi", code: "mw", currency: "MWK" },
  { name: "Mozambique", code: "mz", currency: "MZN" },
  { name: "DR Congo", code: "cd", currency: "CDF" },
  { name: "Zimbabwe", code: "zw", currency: "USD" },
];

const selectedRegion = { country: "Tanzania", code: "tz", currency: "TZS" };

// The selected country is already shown in the country/currency pill.
// Exclude it from the network rows so Tanzania is rendered only once.
const networkFlags = paymentFlags.filter((country) => country.code !== selectedRegion.code);
const flagRowSplit = Math.min(4, networkFlags.length);
const flagRows = [networkFlags.slice(0, flagRowSplit), networkFlags.slice(flagRowSplit)];

const paymentMethods = [
  { name: "Airtel Money", mark: "airtel", tone: "airtel", icon: false },
  { name: "M-Pesa", mark: "M-PESA", tone: "mpesa", icon: false },
  { name: "Mixx by Yas", mark: "mixx", tone: "mixx", icon: false },
  { name: "Bank transfer", mark: "Bank", tone: "bank", icon: true },
  { name: "Crypto", mark: "₿", tone: "crypto", icon: false },
];

function BankMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="bank-mark">
      <path d="M12 3 21 8.2H3z" fill="currentColor" opacity="0.95" />
      <path
        d="M5.4 9.6h2.5v8H5.4zM10.7 9.6h2.6v8h-2.6zM16 9.6h2.5v8H16zM3.2 18.4h17.6v2.2H3.2z"
        fill="currentColor"
      />
    </svg>
  );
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
  const reduced = useReducedMotion() ?? false;
  const popular = services
    .filter((service) => service.rank)
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  const heroServices = popular.length >= 3 ? popular : services;

  return (
    <>
      <section className="hero">
        <div className="hero-grid-background" aria-hidden="true" />
        <CircuitBackground />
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
              TECHFIXUNLOCKER HUB, Africa's best GSM server — unbeatable prices, delivery in
              minutes, local payments.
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
                <span className="hero-location">
                  <img src={`/flags/${selectedRegion.code}.svg`} alt="" />
                  <strong>{selectedRegion.country}</strong>
                  <span>
                    · prices in <b>{selectedRegion.currency}</b>
                  </span>
                </span>
                <ul className="hero-coins" aria-label="Payments accepted">
                  {paymentMethods.map((method) => (
                    <li
                      key={method.name}
                      className={`pay-${method.tone}`}
                      title={method.name}
                      aria-label={method.name}
                    >
                      <span>{method.icon ? <BankMark /> : method.mark}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="hero-flag-rails" aria-label="Local payments across Africa">
                <svg
                  className="hero-flag-circuit"
                  viewBox="0 0 1000 112"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <g className="hero-flag-circuit-traces">
                    <path d="M12 22 H988 M12 90 H988" />
                    <path d="M12 22 V54 H78 V90 M500 22 V90 M988 22 V54 H922 V90" />
                    <path d="M250 22 V42 H330 V70 H420 V90 M750 22 V42 H670 V70 H580 V90" />
                  </g>
                  <g className="hero-flag-circuit-nodes">
                    <circle cx="78" cy="22" r="4" />
                    <circle cx="250" cy="22" r="3.5" />
                    <circle cx="500" cy="22" r="4" />
                    <circle cx="750" cy="22" r="3.5" />
                    <circle cx="922" cy="22" r="4" />
                    <circle cx="78" cy="90" r="4" />
                    <circle cx="250" cy="90" r="3.5" />
                    <circle cx="420" cy="90" r="3.5" />
                    <circle cx="580" cy="90" r="3.5" />
                    <circle cx="750" cy="90" r="3.5" />
                    <circle cx="922" cy="90" r="4" />
                    <circle cx="500" cy="54" r="3.5" />
                  </g>
                  <path className="hero-flag-circuit-pulse" d="M12 22 H988" />
                  <path className="hero-flag-circuit-pulse is-lower" d="M12 90 H988" />
                </svg>
                {flagRows.map((row, rowIndex) => (
                  <ul
                    className={`hero-flag-row${rowIndex === 1 ? " is-offset" : ""}`}
                    key={`row-${rowIndex}`}
                  >
                    {row.map((country) => (
                      <li key={country.code} title={country.name}>
                        <span className="hero-flag-art">
                          <img
                            src={`/flags/${country.code}.svg`}
                            alt={country.name}
                            loading="lazy"
                          />
                        </span>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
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
                          <strong>{money(service.price)}</strong>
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
              <ServiceCard key={service.id} service={service} ranking index={index} />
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
            {categories.map((category, index) => {
              const Icon = [Smartphone, KeyRound, Layers, FolderDown][index] ?? Smartphone;
              return (
                <motion.div key={category.id} {...(reduced ? {} : { whileHover: { y: -5 } })}>
                  <Link to="/services" search={{ category: category.id }} className="category-item">
                    <div className="category-fan" aria-hidden="true">
                      {services
                        .filter((service) => service.category === category.id)
                        .slice(0, 3)
                        .map((service) => (
                          <span className="category-thumb" key={service.id}>
                            <BrandLogo brand={service.brand} />
                          </span>
                        ))}
                    </div>
                    <div className="category-icon">
                      <Icon />
                      <span className="badge">
                        {services.filter((service) => service.category === category.id).length}{" "}
                        services
                      </span>
                    </div>
                    <h3>{category.name.toUpperCase()}</h3>
                    <p>{category.description}</p>
                    <span className="text-link">
                      Explore services
                      <ArrowRight />
                    </span>
                  </Link>
                </motion.div>
              );
            })}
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
              <ServiceCard key={service.id} service={service} index={index} />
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
