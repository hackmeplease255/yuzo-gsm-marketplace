import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight, CheckCircle2, Clock3 } from "lucide-react";
import { money, type Service } from "@/lib/marketplace";
import { ProductArt } from "./product-art";

const MAX_CARDS = 7;

/**
 * 3D coverflow deck: one active card in front, its neighbours behind it on
 * both sides. Every card keeps its identity, so positions move smoothly
 * instead of remounting when the deck advances.
 */
export function HeroVisual({ services }: { services: Service[] }) {
  const reduced = useReducedMotion() ?? false;
  const deck = services.slice(0, MAX_CARDS);
  const total = deck.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [signal, setSignal] = useState(0);
  const booted = useRef(false);

  /* Every time the deck turns, fire the reference-style signal: a bright packet
     leaves the circuit board and lands on the card that is taking focus. */
  useEffect(() => {
    if (!booted.current) {
      booted.current = true;
      return;
    }
    setSignal((count) => count + 1);
  }, [active]);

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
    }, 4600);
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
    >
      <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
      <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
      <div className="hero-particles" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <i key={index} />
        ))}
      </div>
      {signal > 0 && !reduced && (
        <span key={signal} className="hero-deck-signal" aria-hidden="true" />
      )}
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
                rotateY: reduced ? 0 : distance * -12,
                rotateZ: reduced ? 0 : distance * 5,
                z: reduced ? 0 : -depth * 110,
                scale: 1 - depth * 0.1,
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
                  <ProductArt brand={service.brand} />
                  <div className="hero-service-info">
                    <span>
                      {service.category === "rental" ? "TOOL RENTAL" : service.brand.toUpperCase()}
                    </span>
                    <h2>{service.name}</h2>
                    <div>
                      <small>
                        <Clock3 />
                        {service.delivery_time}
                      </small>
                      <strong>{money(service.price)}</strong>
                    </div>
                  </div>
                </Link>
              </div>
            </motion.div>
          );
        })}
        <motion.div
          className="hero-ready-chip"
          initial={reduced ? false : { opacity: 0, y: 12, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.9, type: "spring", stiffness: 220, damping: 17 }}
        >
          <CheckCircle2 /> Order tracking · Ready <ArrowUpRight />
        </motion.div>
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
        {current ? `${current.name}, ${money(current.price)}` : ""}
      </span>
    </div>
  );
}
