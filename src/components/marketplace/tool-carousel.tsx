import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { BrandLogo } from "./product-art";

const tools = [
  { brand: "TSM", label: "TSM Tool", sub: "Licenses & activations" },
  { brand: "AMT", label: "AMT", sub: "Credits & tool access" },
  { brand: "DFT Pro", label: "DFT Pro", sub: "Firmware & flashing" },
  { brand: "UnlockTool", label: "UnlockTool", sub: "Licenses & renewals" },
  { brand: "Phoenix", label: "Phoenix", sub: "IMEI services" },
];

/** Centre-focused glass capsule with an infinite logo carousel. */
export function ToolCarousel() {
  const reduced = useReducedMotion() ?? false;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = tools.length;

  useEffect(() => {
    if (reduced || paused) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % total);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [paused, reduced, total]);

  function relative(index: number) {
    let distance = index - active;
    if (distance > total / 2) distance -= total;
    if (distance <= -total / 2) distance += total;
    return distance;
  }

  const current = tools[active] ?? tools[0]!;

  return (
    <div
      className="tool-carousel"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="tool-capsule"
        role="group"
        aria-label="GSM tools available on TECHFIXUNLOCKER HUB"
      >
        <span className="tool-capsule-shine" aria-hidden="true" />
        <span className="tool-capsule-glint" aria-hidden="true" />
        {tools.map((tool, index) => {
          const distance = relative(index);
          const isActive = distance === 0;
          const depth = Math.min(Math.abs(distance), 2);
          return (
            <motion.div
              className={`tool-capsule-item${isActive ? " is-active" : ""}`}
              key={tool.brand}
              initial={false}
              animate={{
                x: distance * 94,
                scale: isActive ? 1.12 : 0.86 - (depth === 2 ? 0.06 : 0),
                opacity: Math.abs(distance) <= 1 ? 1 : 0.34,
              }}
              transition={{ type: "spring", stiffness: 150, damping: 20 }}
              style={{
                zIndex: 5 - depth,
                pointerEvents: Math.abs(distance) <= 1 ? "auto" : "none",
              }}
              aria-hidden={Math.abs(distance) > 1}
            >
              <Link
                to="/services"
                search={{ q: tool.brand }}
                aria-label={`${tool.label}: ${tool.sub}`}
                tabIndex={isActive ? 0 : -1}
              >
                <span className="tool-disc">
                  <span className="tool-disc-fallback" aria-hidden="true">
                    {tool.brand.slice(0, 2).toUpperCase()}
                  </span>
                  <BrandLogo brand={tool.brand} />
                </span>
                <span className="tool-name">{tool.label}</span>
              </Link>
            </motion.div>
          );
        })}
      </div>
      <span className="tool-rail" aria-hidden="true" />
      <p className="tool-caption" aria-live="polite">
        <strong>{current.label}</strong>
        <span>{current.sub}</span>
      </p>
    </div>
  );
}
