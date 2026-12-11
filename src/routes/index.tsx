import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Clock3,
  ShieldCheck,
  Headphones,
  Globe,
  Zap,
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
import { HeroVisual } from "@/components/marketplace/hero-visual";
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

const paymentFlags = [
  { name: "Tanzania", flag: "🇹🇿" },
  { name: "Kenya", flag: "🇰🇪" },
  { name: "Uganda", flag: "🇺🇬" },
  { name: "Rwanda", flag: "🇷🇼" },
  { name: "Burundi", flag: "🇧🇮" },
  { name: "Zambia", flag: "🇿🇲" },
  { name: "Malawi", flag: "🇲🇼" },
  { name: "Mozambique", flag: "🇲🇿" },
  { name: "DR Congo", flag: "🇨🇩" },
  { name: "Zimbabwe", flag: "🇿🇼" },
];

const paymentCoins = [
  { sign: "₿", name: "Bitcoin" },
  { sign: "₮", name: "Tether" },
  { sign: "BNB", name: "BNB" },
  { sign: "Ξ", name: "Ethereum" },
  { sign: "TRX", name: "TRON" },
];

function AnimatedLine({
  text,
  offset,
  reduced,
}: {
  text: string;
  offset: number;
  reduced: boolean;
}) {
  let index = 0;
  const words = text.split(" ");
  return (
    <span className="headline-line" aria-hidden="true">
      {words.map((word, wordIndex) => (
        <span className="headline-word" key={`${word}-${wordIndex}`}>
          {Array.from(word).map((character, charIndex) => {
            const delay = offset + index * 0.022;
            index += 1;
            return (
              <motion.span
                className="headline-char"
                key={`${character}-${charIndex}`}
                initial={reduced ? false : { opacity: 0, y: 24, rotateX: -65 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{
                  duration: 0.45,
                  delay: reduced ? 0 : delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {character}
              </motion.span>
            );
          })}
        </span>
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
                  <span aria-hidden="true">🇹🇿</span> Tanzania · prices in TZS
                </span>
                <ul className="hero-coins" aria-label="Crypto payments accepted">
                  {paymentCoins.map((coin) => (
                    <li key={coin.name} title={coin.name}>
                      {coin.sign}
                    </li>
                  ))}
                </ul>
              </div>
              <ul className="hero-flags" aria-label="Local payments across Africa">
                {paymentFlags.map((country) => (
                  <li key={country.name} title={country.name}>
                    <span aria-hidden="true">{country.flag}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </motion.div>
          <HeroVisual services={heroServices} />
        </div>
      </section>

      <div className="trust-bar">
        <div className="container trust-inner">
          {[
            { Icon: ShieldCheck, title: "Secure transactions", sub: "Your balance, protected" },
            { Icon: Zap, title: "Faster delivery", sub: "More work. Less waiting." },
            { Icon: Headphones, title: "Expert support", sub: "Real help when you need it" },
            {
              Icon: Globe,
              title: "Built for Tanzania & beyond",
              sub: "Local payments · Prices in TZS",
            },
          ].map(({ Icon, title, sub }) => (
            <div key={title}>
              <Icon />
              <span>
                {title}
                <small>{sub}</small>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="home-catalogue">
        <RevealSection className="container section">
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
                          <span>
                            <Clock3 size={10} />
                            {service.delivery_time}
                          </span>
                          <strong>{money(service.price)}</strong>
                        </div>
                      </div>
                    </Link>
                  ))}
              </motion.article>
            ))}
          </div>
        </RevealSection>

        <RevealSection className="container section pt-0">
          <div className="section-head">
            <div>
              <p className="section-eyebrow">TRUSTED BY GSM PROFESSIONALS</p>
              <h2>Most popular services</h2>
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
        </RevealSection>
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

      <RevealSection className="container section">
        <div className="section-head">
          <div>
            <p className="section-eyebrow">STAY ONE STEP AHEAD</p>
            <h2>Freshly added services</h2>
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
      </RevealSection>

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
          <Button asChild size="sm">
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
