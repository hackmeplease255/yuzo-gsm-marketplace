import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight, CheckCircle2, Clock3 } from "lucide-react";
import { money, type Service } from "@/lib/marketplace";
import { ProductArt } from "./product-art";

export function HeroVisual({ services }: { services: Service[] }) {
  const reduced = useReducedMotion();
  const scene = useRef<HTMLDivElement>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, { stiffness: 110, damping: 20 });
  const springY = useSpring(pointerY, { stiffness: 110, damping: 20 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [7, -7]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-8, 8]);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const pages = Math.max(1, Math.ceil(services.length / 3));
  const featured = [0, 1, 2]
    .map((offset) => services[(slide * 3 + offset) % services.length])
    .filter((service): service is Service => Boolean(service));
  const positions = ["left", "main", "right"];

  useEffect(() => {
    if (pages < 2) return;
    if (reduced || paused) return;
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % pages), 6500);
    return () => window.clearInterval(timer);
  }, [pages, paused, reduced]);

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

  return (
    <div
      className="hero-visual"
      onPointerMove={tilt}
      onPointerLeave={() => {
        reset();
        setPaused(false);
      }}
      onPointerEnter={() => setPaused(true)}
      ref={scene}
    >
      <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
      <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
      <div className="hero-particles" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <i key={index} />
        ))}
      </div>
      <motion.div
        className="hero-scene"
        {...(reduced
          ? {}
          : { style: { rotateX, rotateY, transformStyle: "preserve-3d" as const } })}
        initial={reduced ? false : { opacity: 0, scale: 0.92, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
      >
        <AnimatePresence initial={false}>
          {featured.map((service, index) => {
            const position = positions[index] ?? "right";
            return (
              <motion.div
                className={`hero-service hero-service-${position}`}
                key={`${service.id}-${slide}`}
                initial={
                  reduced
                    ? false
                    : { opacity: 0, y: 24, rotate: index === 0 ? -10 : index === 2 ? 10 : 0 }
                }
                animate={
                  reduced
                    ? { opacity: 1 }
                    : {
                        opacity: 1,
                        y: [0, index === 1 ? -11 : -7, 0],
                        rotate: index === 0 ? -7 : index === 2 ? 7 : 0,
                      }
                }
                exit={{ opacity: 0, y: -16, transition: { duration: 0.24 } }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                        opacity: { duration: 0.45, delay: index * 0.07 },
                        y: {
                          duration: 5 + index,
                          repeat: Infinity,
                          ease: "easeInOut",
                          delay: index * 0.5,
                        },
                        rotate: { duration: 0.6, delay: index * 0.07 },
                      }
                }
              >
                <Link
                  to="/services/$slug"
                  params={{ slug: service.slug }}
                  aria-label={`View ${service.name}`}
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
              </motion.div>
            );
          })}
        </AnimatePresence>
        <motion.div
          className="hero-ready-chip"
          initial={reduced ? false : { opacity: 0, y: 12, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.95, type: "spring", stiffness: 220, damping: 17 }}
        >
          <CheckCircle2 /> Order tracking · Ready <ArrowUpRight />
        </motion.div>
      </motion.div>
      {pages > 1 && (
        <div className="hero-pager" role="tablist" aria-label="Featured services">
          {Array.from({ length: pages }, (_, index) => (
            <button
              key={index}
              type="button"
              role="tab"
              aria-selected={index === slide}
              aria-label={`Show featured services, page ${index + 1}`}
              className={index === slide ? "active" : ""}
              onClick={() => setSlide(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
