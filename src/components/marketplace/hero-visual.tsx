import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
} from "react";
import { Link } from "@tanstack/react-router";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { BadgeCheck, CreditCard, FileText, Layers, Smartphone, UnlockKeyhole } from "lucide-react";
import { type Service } from "@/lib/marketplace";
import { formatMarketPrice } from "@/lib/markets";
import { useMarket } from "./market-provider";
import { ProductArt } from "./product-art";
import { HeroBoard, HeroCircuitFlow } from "./hero-board";

const MAX_CARDS = 3;
/** Reference cadence: rest, signal travels up the trace, card wakes, then turns. */
const REST_MS = 4200;
const SIGNAL_MS = 1000;
const WAKE_MS = 280;
const WRAP_MS = 760;
const TOUCH_HOLD_MS = 1600;

function relativeIndex(index: number, active: number, total: number) {
  let distance = index - active;
  if (total === 2) return distance;
  if (distance > total / 2) distance -= total;
  if (distance <= -total / 2) distance += total;
  return distance;
}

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
 * Cyan outline that draws around the card that just came to the front, the
 * same "wake" cue the reference fan uses. The card is measured so the outline
 * follows the rounded border at every breakpoint.
 */
function HeroCardOutline({ active, glowId }: { active: boolean; glowId: number }) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const update = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      setSize((current) => (current.w === w && current.h === h ? current : { w, h }));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (active && glowId > 0) setPlaying(true);
    if (!active) setPlaying(false);
  }, [active, glowId]);

  const { w, h } = size;
  const glow = active && glowId > 0 && playing && w > 0 && h > 0;
  const midY = h / 2;
  const radius = 17.5;
  const offset = 2.5;
  const corner = radius - offset;
  const topPath =
    w > 0 && h > 0
      ? `M ${w + offset} ${midY} V ${corner} A ${radius} ${radius} 0 0 0 ${w - corner} ${-offset} H ${corner} A ${radius} ${radius} 0 0 0 ${-offset} ${corner} V ${midY}`
      : "";
  const bottomPath =
    w > 0 && h > 0
      ? `M ${w + offset} ${midY} V ${h - corner} A ${radius} ${radius} 0 0 1 ${w - corner} ${h + offset} H ${corner} A ${radius} ${radius} 0 0 1 ${-offset} ${h - corner} V ${midY}`
      : "";

  return (
    <span ref={hostRef} className={`hero-card-outline${glow ? " is-glow" : ""}`} aria-hidden="true">
      {w > 0 && h > 0 && (
        <svg
          key={`${glowId}-${w}-${h}`}
          width={w + 8}
          height={h + 8}
          viewBox={`-4 -4 ${w + 8} ${h + 8}`}
          focusable="false"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setPlaying(false);
          }}
        >
          {(["is-halo", "is-line"] as const).map((kind) => (
            <g key={kind}>
              <path className={kind} d={topPath} pathLength={1} />
              <path className={kind} d={bottomPath} pathLength={1} />
            </g>
          ))}
        </svg>
      )}
    </span>
  );
}

/**
 * 3D coverflow deck: one active card in front, its neighbours behind it on
 * both sides. Every card keeps its identity, so positions move smoothly
 * instead of remounting when the deck advances. Autoplay follows the
 * reference sequence: circuit signal runs up, next card wakes, then turns;
 * hovering, focus, hidden tabs and off-screen all pause it.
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
  const activeRef = useRef(active);
  activeRef.current = active;

  const visualRef = useRef<HTMLDivElement>(null);
  const reasonsRef = useRef({
    hover: false,
    focus: false,
    hidden: false,
    offscreen: false,
    touch: false,
  });
  const [paused, setPaused] = useState(false);
  const setReason = useCallback((key: keyof typeof reasonsRef.current, on: boolean) => {
    if (reasonsRef.current[key] === on) return;
    reasonsRef.current[key] = on;
    setPaused(Object.values(reasonsRef.current).some(Boolean));
  }, []);

  const [signalId, setSignalId] = useState(0);
  const [signalOn, setSignalOn] = useState(false);
  const [waking, setWaking] = useState<number | null>(null);
  const [glowId, setGlowId] = useState(0);
  const [wrapping, setWrapping] = useState<number[]>([]);
  const wrapTimer = useRef<number | null>(null);
  const touchReleaseTimer = useRef<number | null>(null);
  const firstCycle = useRef(true);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springX = useSpring(pointerX, { stiffness: 110, damping: 20 });
  const springY = useSpring(pointerY, { stiffness: 110, damping: 20 });
  const rotateX = useTransform(springY, [-0.5, 0.5], [6, -6]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-7, 7]);

  const select = useCallback(
    (target: number) => {
      const current = activeRef.current;
      const normalized = ((target % total) + total) % total;
      if (normalized === current) return;
      if (wrapTimer.current) window.clearTimeout(wrapTimer.current);
      const nextWrapping: number[] = [];
      if (total > 2) {
        for (let i = 0; i < total; i++) {
          const oldDistance = relativeIndex(i, current, total);
          const newDistance = relativeIndex(i, normalized, total);
          if (
            Math.abs(oldDistance) === 1 &&
            Math.abs(newDistance) === 1 &&
            oldDistance !== newDistance
          ) {
            nextWrapping.push(i);
          }
        }
      }
      setWrapping(nextWrapping);
      if (nextWrapping.length) {
        wrapTimer.current = window.setTimeout(() => setWrapping([]), WRAP_MS);
      }
      setWaking(null);
      setSignalOn(false);
      activeRef.current = normalized;
      setActive(normalized);
      setGlowId((count) => count + 1);
    },
    [total],
  );

  // Autoplay: rest -> signal climbs the circuit -> next card wakes -> turn.
  useEffect(() => {
    if (total < 2 || reduced || paused) return;
    let cancelled = false;
    let pulseTimer = 0;
    let wakeTimer = 0;
    const next = (active + 1) % total;
    // The reference deck sends the first signal quickly (1.5s), then rests 4.2s.
    const wait = firstCycle.current ? 1500 : REST_MS;
    const restTimer = window.setTimeout(() => {
      if (cancelled) return;
      firstCycle.current = false;
      setSignalId((count) => count + 1);
      setSignalOn(true);
      pulseTimer = window.setTimeout(() => {
        if (cancelled) return;
        setSignalOn(false);
        setWaking(next);
        wakeTimer = window.setTimeout(() => {
          if (cancelled) return;
          setWaking(null);
          select(next);
        }, WAKE_MS);
      }, SIGNAL_MS);
    }, REST_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(restTimer);
      window.clearTimeout(pulseTimer);
      window.clearTimeout(wakeTimer);
      setSignalOn(false);
      setWaking(null);
    };
  }, [active, paused, reduced, total, select]);

  useEffect(() => {
    const onVisibility = () => setReason("hidden", document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [setReason]);

  useEffect(() => {
    const el = visualRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (entry) setReason("offscreen", !entry.isIntersecting);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [setReason]);

  useEffect(
    () => () => {
      if (wrapTimer.current) window.clearTimeout(wrapTimer.current);
      if (touchReleaseTimer.current) window.clearTimeout(touchReleaseTimer.current);
    },
    [],
  );

  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const swipedAt = useRef(0);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - bounds.left) / bounds.width - 0.5);
    pointerY.set((event.clientY - bounds.top) / bounds.height - 0.5);
  }

  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = swipe.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      swipe.current = null;
      swipedAt.current = Date.now();
      select(activeRef.current + (dx < 0 ? 1 : total - 1));
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    tilt(event);
    moveSwipe(event);
  }

  function handlePointerOver(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const target = event.target;
    const onInteractive =
      target instanceof Element && !!target.closest(".hero-service-slot, .hero-pager");
    setReason("hover", onInteractive);
  }

  function handlePointerLeave() {
    pointerX.set(0);
    pointerY.set(0);
    setReason("hover", false);
  }

  function beginSwipe(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") return;
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    setReason("touch", true);
    if (touchReleaseTimer.current) window.clearTimeout(touchReleaseTimer.current);
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") return;
    swipe.current = null;
    if (touchReleaseTimer.current) window.clearTimeout(touchReleaseTimer.current);
    touchReleaseTimer.current = window.setTimeout(() => setReason("touch", false), TOUCH_HOLD_MS);
  }

  function handleFocus(event: FocusEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.matches(":focus-visible")) {
      setReason("focus", true);
    }
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (
      !(event.relatedTarget instanceof Node) ||
      !event.currentTarget.contains(event.relatedTarget)
    ) {
      setReason("focus", false);
    }
  }

  const current = deck[active];

  return (
    <div
      ref={visualRef}
      className="hero-visual"
      onPointerMove={handlePointerMove}
      onPointerOver={handlePointerOver}
      onPointerLeave={handlePointerLeave}
      onPointerDown={beginSwipe}
      onPointerUp={endSwipe}
      onPointerCancel={endSwipe}
      onFocusCapture={handleFocus}
      onBlurCapture={handleBlur}
      onClickCapture={(event) => {
        if (swipedAt.current && Date.now() - swipedAt.current < 700) {
          swipedAt.current = 0;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <HeroBoard />
      <HeroCircuitFlow signalId={signalOn ? signalId : 0} />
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
          const distance = relativeIndex(index, active, total);
          const depth = Math.min(Math.abs(distance), 3);
          const isActive = distance === 0;
          const visible = Math.abs(distance) <= 1;
          const isWrapping = wrapping.includes(index);
          const isWaking = waking === index;
          const slotClass = isActive ? "is-active" : distance < 0 ? "is-left" : "is-right";
          return (
            <div
              className={`hero-service hero-service-slot ${slotClass}${isWrapping ? " is-wrapping" : ""}${isWaking ? " is-waking" : ""}`}
              key={service.id}
              aria-hidden={!visible}
              style={{
                zIndex: isWrapping ? 8 : 10 - depth,
                pointerEvents: visible ? "auto" : "none",
              }}
            >
              <div className={`hero-service-float${isActive ? " is-active" : ""}`}>
                <HeroCardOutline active={isActive} glowId={glowId} />
                <Link
                  to="/services/$slug"
                  params={{ slug: service.slug }}
                  aria-label={isActive ? `View ${service.name}` : `Bring ${service.name} to front`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={(event) => {
                    if (isActive) return;
                    if (
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    ) {
                      return;
                    }
                    event.preventDefault();
                    select(index);
                  }}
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
            </div>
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
              onClick={() => select(index)}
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
