import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { shouldOpenQuickOrder, useQuickOrder } from "@/components/marketplace/home-page/quick-order";
import { categoryLabel, isVerifiedService, type Service } from "@/lib/marketplace";
import { formatMarketPrice, type Market } from "@/lib/markets";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { brandImageSrc } from "@/components/marketplace/other-features/product-art";
import { HeroBoard } from "./HeroBoard";

function Arrow({ size, className }: { size: number; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

type HeroKind = "tool" | "credits" | "tecno";

function TypeIcon({ kind }: { kind: HeroKind }) {
  if (kind === "tecno") {
    return (
      <svg
        viewBox="0 0 24 24"
        width="13"
        height="13"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="icon"
      >
        <rect x="5.6" y="2.6" width="12.8" height="18.8" rx="3" />
        <path d="M10.3 5.3h3.4" />
        <path d="M8.8 11.2v4.4M11 11.2v4.4M13 11.2v4.4M15.2 11.2v4.4" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="currentColor"
      fillRule="evenodd"
      stroke="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="icon"
    >
      {kind === "tool" ? (
        <>
          <path d="M12 2.9 22 7.8l-10 4.9-10-4.9 10-4.9Z" />
          <path d="M12 15 4.9 11.5 2 12.9l10 4.9 10-4.9-2.9-1.4L12 15Z" />
          <path d="M12 19.3 4.9 15.8 2 17.2l10 4.9 10-4.9-2.9-1.4-7.1 3.5Z" opacity=".5" />
        </>
      ) : (
        <path d="M4.4 4.6h15.2a2.3 2.3 0 0 1 2.3 2.3v10.2a2.3 2.3 0 0 1-2.3 2.3H4.4a2.3 2.3 0 0 1-2.3-2.3V6.9a2.3 2.3 0 0 1 2.3-2.3Zm-.3 4.1v2.1h15.8V8.7H4.1Zm2.5 5.6v1.9h4.6v-1.9H6.6Z" />
      )}
    </svg>
  );
}

function GoldBadge() {
  return (
    <span
      className="service-order-badge service-order-badge--gold"
      data-badge-tier="gold"
      title="Gold Best-seller"
      aria-label="Gold Best-seller"
      style={{ "--sob-size": "16px" } as CSSProperties}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          className="sob-seal"
          d="M10.85 2.00Q12.00 0.55 13.15 2.00Q14.29 3.45 16.01 2.77Q17.72 2.08 17.99 3.91Q18.26 5.74 20.09 6.01Q21.92 6.28 21.23 7.99Q20.55 9.71 22.00 10.85Q23.45 12.00 22.00 13.15Q20.55 14.29 21.23 16.01Q21.92 17.72 20.09 17.99Q18.26 18.26 17.99 20.09Q17.73 21.92 16.01 21.23Q14.29 20.55 13.15 22.00Q12.00 23.45 10.85 22.00Q9.71 20.55 7.99 21.23Q6.28 21.92 6.01 20.09Q5.74 18.26 3.91 17.99Q2.08 17.73 2.77 16.01Q3.45 14.29 2.00 13.15Q0.55 12.00 2.00 10.85Q3.45 9.71 2.77 7.99Q2.08 6.28 3.91 6.01Q5.74 5.74 6.01 3.91Q6.27 2.08 7.99 2.77Q9.71 3.45 10.85 2.00Z"
        />
        <path className="sob-sheen" d="M6.4 9.6A6.8 6.8 0 0 1 17.6 9.6A9.5 5.8 0 0 0 6.4 9.6Z" />
        <path className="sob-check" d="M7.6 12.3L10.6 15.2L16.6 9.1" />
      </svg>
    </span>
  );
}

/** Split a trailing "[6 hours]" or "(Old User)" so the title can clamp like the reference. */
function splitServiceName(name: string) {
  const clean = name.replace(/\s+/g, " ").trim();
  const match = clean.match(/^(.*?)\s+(\[[^\]]+\]|\([^)]+\))$/);
  if (match?.[1] && match[2]) return { head: match[1], tail: ` ${match[2]}` };
  return { head: clean, tail: "" };
}

function serviceKind(service: Service): { label: string; kind: HeroKind; acc: string } {
  const category = service.slug === "files-tecno" ? "imei" : service.category;
  if (category === "rental") {
    return { label: categoryLabel(category) ?? "Tool Rental", kind: "tool", acc: "amber" };
  }
  if (category === "licenses") {
    return {
      label: categoryLabel(category) ?? "Licenses & Credits",
      kind: "credits",
      acc: "indigo",
    };
  }
  if (category === "imei") {
    return { label: categoryLabel(category) ?? "IMEI / SN Service", kind: "tecno", acc: "teal" };
  }
  return { label: categoryLabel(category) ?? "File Services", kind: "credits", acc: "teal" };
}

/** Delivery speed shown as four signal bars, matching the reference card. */
function speedBars(deliveryTime: string) {
  const text = deliveryTime.toLowerCase();
  if (text.includes("instant")) return 4;
  if (text.includes("min")) return 3;
  if (text.includes("hour") || text.includes("hr")) return 2;
  return 1;
}

function splitPrice(price: number, market: Market) {
  const formatted = formatMarketPrice(price, market).trim();
  const [num, cur] = formatted.split(/\s+/);
  return { num: num ?? formatted, cur: cur ?? market.currency };
}

function FanCard({ service, slot, market }: { service: Service; slot: number; market: Market }) {
  const { head, tail } = splitServiceName(service.name);
  const { label, kind, acc } = serviceKind(service);
  const bars = speedBars(service.delivery_time);
  const { num, cur } = splitPrice(service.price, market);
  const art = brandImageSrc(service.brand);
  const [artFailed, setArtFailed] = useState(false);
  const { openQuickOrder } = useQuickOrder();
  const handleCardClick = (event: MouseEvent<HTMLElement>) => {
    if (!shouldOpenQuickOrder(event)) return;
    event.preventDefault();
    openQuickOrder(service);
  };
  useEffect(() => setArtFailed(false), [art]);

  return (
    <div className="nx-fan-slot" data-fan-card="" data-slot={slot}>
      <div className="nx-fan-lift">
        <Link
          to="/services/$slug"
          params={{ slug: service.slug }}
          className="nx-card nx-fan-card"
          onClick={handleCardClick}
          aria-label={service.name}
          data-speed={bars}
          tabIndex={slot === 0 ? 0 : -1}
        >
          <span className="nx-card-media" data-acc={acc}>
            {art && !artFailed ? (
              <img
                src={art}
                alt=""
                width={480}
                height={320}
                loading="eager"
                decoding="async"
                onError={() => setArtFailed(true)}
              />
            ) : (
              <span className="nx-card-fallback">{service.brand || service.name}</span>
            )}
          </span>
          <span className="nx-card-body">
            <small className="nx-card-type" data-acc={acc}>
              <TypeIcon kind={kind} /> {label}
            </small>
            <h3 className="nx-card-name" title={service.name}>
              <span className="service-card-head">{head}</span>
              {isVerifiedService(service) && <GoldBadge />}
              {tail ? <span className="service-card-tail">{tail}</span> : null}
            </h3>
            <span className="service-card-foot">
              <span className="service-speed">
                <span className="service-speed-bars" aria-hidden="true">
                  {[1, 2, 3, 4].map((bar) => (
                    <i key={bar} className={bar <= bars ? "is-on" : ""} />
                  ))}
                </span>{" "}
                <span className="service-speed-label">{service.delivery_time}</span>
              </span>{" "}
              <span className="service-lead" aria-hidden="true">
                <i className="service-lead-line" />
                <i className="service-lead-flow">
                  <i />
                </i>
              </span>{" "}
              <span className="service-price">
                <span className="service-price-num">{num}</span>{" "}
                <span className="service-price-cur">{cur}</span>
              </span>
            </span>
          </span>
        </Link>
      </div>
    </div>
  );
}

/**
 * Reference hero fan: the front card in the middle, its neighbours fanned on
 * each side over the circuit board. The motion engine in hero-fan.ts drives the
 * slots, dots, outline and autoplay; each card links to the real service page.
 */
export function HeroFan({ services }: { services: Service[] }) {
  const { market } = useMarket();

  return (
    <div
      className="nx-fan is-circuit"
      data-fan=""
      role="group"
      aria-label="One service per catalogue"
    >
      <div className="nx-fan-rig">
        <HeroBoard />
        <span className="nx-board-signal" aria-hidden="true" />
        <span className="nx-board-spark" aria-hidden="true" />
        <span className="nx-fan-floor" aria-hidden="true" />
        <svg className="nx-fan-trace" viewBox="-10 212 120 44" aria-hidden="true" focusable="false">
          <path d="M0 221V246H74L88 232" />
        </svg>
        <span className="nx-fan-pulse" aria-hidden="true" />
        <span className="nx-fan-spark" aria-hidden="true" />
        {services.map((service, index) => (
          <FanCard key={service.id} service={service} slot={index} market={market} />
        ))}
      </div>
      <div className="nx-fan-dots" role="group" aria-label="Choose the card">
        {services.map((service, index) => (
          <button
            key={service.id}
            type="button"
            data-fan-dot=""
            aria-label={`Bring to front: ${service.name}`}
            aria-current={index === 0 ? "true" : undefined}
          >
            <i />
          </button>
        ))}
      </div>
    </div>
  );
}

export { Arrow as HeroArrow };
