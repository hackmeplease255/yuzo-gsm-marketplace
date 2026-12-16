import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import {
  BadgeCheck,
  CreditCard,
  FileText,
  Layers,
  Smartphone,
  UnlockKeyhole,
} from "lucide-react";
import { type Service } from "@/lib/marketplace";
import { formatMarketPrice } from "@/lib/markets";
import { useMarket } from "./market-provider";
import { ProductArt } from "./product-art";
import { HeroBoard } from "./hero-board";

const MAX_CARDS = 3;

function ServiceCategory({ service }: { service: Service }) {
  const category = service.slug === "files-tecno" ? "imei" : service.category;
  const isRental = category === "rental";
  const isImei = category === "imei";
  const isLicense = category === "licenses";
  const Icon = isRental ? Layers : isImei ? Smartphone : isLicense ? CreditCard : FileText;
  const label = isRental
    ? "Tool rental"
    : isImei
      ? "IMEI / SN service"
      : isLicense
        ? "Licenses & Credits"
        : "File services";

  return (
    <span className="hero-service-category">
      <Icon aria-hidden="true" />
      {label}
    </span>
  );
}

function HeroArtwork({ service }: { service: Service }) {
  if (service.slug === "files-tecno") {
    return (
      <div className="product-art hero-feature-art hero-tecno-art" aria-hidden="true">
        <span className="product-circuit" />
        <span className="hero-feature-copy">
          <strong>TECNO</strong>
          <b>ID Password</b>
        </span>
        <span className="hero-feature-phone">
          <i />
          <small>Confirm password</small>
          <em />
        </span>
      </div>
    );
  }

  if (service.slug === "llm-credit") {
    return (
      <div className="product-art hero-feature-art hero-llm-art" aria-hidden="true">
        <span className="product-circuit" />
        <span className="hero-feature-copy">
          <strong>053</strong>
          <b>053LLM TOOL</b>
        </span>
        <span className="hero-feature-phone">
          <i />
          <small>Welcome</small>
          <em />
        </span>
      </div>
    );
  }

  if (service.slug === "unlocktool-rent-6h") {
    return (
      <div className="product-art hero-unlocktool-art" aria-hidden="true">
        <span className="product-circuit" />
        <span className="hero-unlocktool-box">
          <span className="hero-unlocktool-label">UNLOCK TOOL</span>
          <span className="hero-unlocktool-emblem">
            <UnlockKeyhole />
          </span>
        </span>
      </div>
    );
  }

  return <ProductArt brand={service.brand} />;
}

function HeroServiceName({ service }: { service: Service }) {
  if (service.slug === "unlocktool-rent-6h") return "Unlock Tool Rent For [6 hours]";
  if (service.slug === "llm-credit") return "053LLM TOOL Credit Refill (Old User)";
  return service.name;
}

/**
 * 3D coverflow deck: one active card in front, its neighbours behind it on
 * both sides. Every card keeps its identity, so positions move smoothly
 * instead of remounting when the deck advances.
 */
export function HeroVisual({ services }: { services: Service[] }) {
  const reduced = useReducedMotion() ?? false;
  const { market } = useMarket();
  const deck = services.slice(0, MAX_CARDS);
  const total = deck.length;
  const [active, setActive] = useState(() => {
    const openingCard = deck.findIndex((service) => service.slug === "unlocktool-rent-6h");
    return openingCard >= 0 ? openingCard : 0;
  });
  const [paused, setPaused] = useState(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, { stiffness: 110, damping: 20 });
  const springY = useSpring(pointerY, { stiffness: 110, damping: 20 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [6, -6]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-7, 7]);

  useEffect(() => {
    if (total < 2 || reduced || paused) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % total);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [total, paused, reduced]);

  useEffect(() => {
    if (active >= total) setActive(0);
  }, [active, total]);

  function relative(index: number) {
    let distance = index - active;
    if (distance > total / 2) distance -= total;
    if (distance <= -total / 2) distance += total;
    return distance;
  }

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - bounds.left) / bounds.width - 0.5);
    pointerY.set((event.clientY - bounds.top) / bounds.height - 0.5);
  }

  function reset() {
    pointerX.set(0);
    pointerY.set(0);
  }

  const touchStart = useRef<number | null>(null);

  function beginSwipe(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") return;
    touchStart.current = event.clientX;
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    if (touchStart.current === null) return;
    const delta = event.clientX - touchStart.current;
    touchStart.current = null;
    if (Math.abs(delta) < 40 || total < 2) return;
    setActive((current) => (current + (delta < 0 ? 1 : total - 1)) % total);
  }

  const current = deck[active];

  return (
    <div
      className="hero-visual"
      onPointerMove={tilt}
      onPointerLeave={() => {
        reset();
        setPaused(false);
      }}
      onPointerEnter={() => setPaused(true)}
      onPointerDown={beginSwipe}
      onPointerUp={endSwipe}
      onPointerCancel={() => {
        touchStart.current = null;
      }}
    >
      <HeroBoard />
      <motion.div
        className="hero-scene"
        {...(reduced
          ? {}
          : { style: { rotateX, rotateY, transformStyle: "preserve-3d" as const } })}
        initial={reduced ? false : { opacity: 0, scale: 0.94, y: 26 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      >
        {deck.map((service, index) => {
          const distance = relative(index);
          const depth = Math.min(Math.abs(distance), 3);
          const isActive = distance === 0;
          const visible = Math.abs(distance) <= 1;
          return (
            <motion.div
              className={`hero-service hero-service-slot${isActive ? " is-active" : ""}`}
              key={service.id}
              aria-hidden={!visible}
              initial={false}
              animate={{
                x: `${distance * 72}%`,
                y: isActive ? 0 : 45,
                rotateY: 0,
                rotateZ: 0,
                z: 0,
                scale: isActive ? 1 : 1,
                opacity: visible ? 1 : 0,
              }}
              transition={{
                type: "spring",
                stiffness: 115,
                damping: 19,
                mass: 0.9,
                opacity: { duration: 0.3 },
              }}
              style={{
                zIndex: 10 - depth,
                transformPerspective: 1100,
                pointerEvents: visible ? "auto" : "none",
              }}
            >
              <div className={`hero-service-float${isActive ? " is-active" : ""}`}>
                <Link
                  to="/services/$slug"
                  params={{ slug: service.slug }}
                  aria-label={`View ${service.name}`}
                  tabIndex={isActive ? 0 : -1}
                >
                  <HeroArtwork service={service} />
                  <div className="hero-service-info">
                    <ServiceCategory service={service} />
                    <h2>
                      <span className="hero-service-name">
                        <HeroServiceName service={service} />
                      </span>
                      {(service.rank ?? 0) > 0 && (
                        <BadgeCheck aria-label="Verified service" className="hero-verified" />
                      )}
                    </h2>
                    <div>
                      <small>
                        <span className="hero-signal-mark" aria-hidden="true">
                          <i />
                          <i />
                          <i />
                          <i />
                        </span>
                        {service.delivery_time}
                      </small>
                      <span className="hero-price-trail" aria-hidden="true" />
                      <strong>{formatMarketPrice(service.price, market)}</strong>
                    </div>
                  </div>
                </Link>
              </div>
            </motion.div>
          );
        })}

      </motion.div>
      {total > 1 && (
        <div className="hero-pager" role="tablist" aria-label="Featured services">
          {deck.map((service, index) => (
            <button
              key={service.id}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={`Show ${service.name}`}
              className={index === active ? "active" : ""}
              onClick={() => setActive(index)}
            />
          ))}
        </div>
      )}
      <span className="screen-reader-only" aria-live="polite">
        {current ? `${current.name}, ${formatMarketPrice(current.price, market)}` : ""}
      </span>
    </div>
  );
}
