import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import type { Service } from "@/lib/marketplace";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { HeroMarketSelector, CountryFlagNetwork } from "@/components/marketplace/other-features/country-selector";
import { PaymentMethodLogos } from "@/components/marketplace/payments/payment-logos";
import { HeroFan, HeroArrow } from "./HeroFan";
import { initHero } from "./hero-fan";
import styles from "./Hero.module.css";

/**
 * Homepage hero: headline, calls to action, market band and the animated
 * service card fan. Card motion is wired by initHero against the live deck.
 */
export function Hero({ services }: { services: Service[] }) {
  const { market, selectMarket } = useMarket();
  const heroRef = useRef<HTMLDivElement>(null);
  const heroDeckKey = services.map((service) => service.id).join("|");

  useEffect(() => {
    const root = heroRef.current;
    if (!root) return undefined;
    return initHero(root);
  }, [heroDeckKey]);

  return (
    <div className={`nx-hero-root ${styles["heroRoot"]}`} ref={heroRef}>
      <section className="nx-hero nx-bleed" aria-label="GSM server for your online orders">
        <div className="nx-shell nx-hero-grid">
          <div className="nx-hero-copy">
            <h1>
              GSM server to order <span className="nx-grad">your services online</span>
            </h1>
            <p className="nx-hero-sub">
              TECHFIX UNLOCKER HUB — Your trusted GSM service marketplace. Access professional
              unlocking services, credits, tool rentals, and more.
            </p>
            <div className="nx-hero-cta">
              <Link className="nx-btn nx-btn-gold" to="/register">
                Create my free account <HeroArrow size={18} className="icon nx-ico" />
              </Link>{" "}
              <Link className="nx-btn nx-btn-glass" to="/services">
                Browse services
                <HeroArrow size={16} className="icon nx-ico nx-hero-link-ico" />
              </Link>
            </div>
            <div className="nx-hero-band">
              <HeroMarketSelector />
              <PaymentMethodLogos market={market} />
              <CountryFlagNetwork selected={market} onSelect={selectMarket} />
            </div>
          </div>
          <HeroFan services={services} />
        </div>
      </section>
    </div>
  );
}
