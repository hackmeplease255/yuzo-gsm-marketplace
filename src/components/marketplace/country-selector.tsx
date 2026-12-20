import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { markets, type Market } from "@/lib/markets";
import { useMarket } from "./market-provider";

/** Selected country pill with an accessible market menu. */
export function MarketSelector({ compact = false }: { compact?: boolean }) {
  const { market, selectMarket } = useMarket();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className={`market-selector${compact ? " nav-market" : ""}`} ref={wrap}>
      <button
        type="button"
        className={`market-pill${compact ? " market-pill-compact" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country: ${market.name}, prices in ${market.currency}. Change country`}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="market-pill-flag" aria-hidden="true">
          <img src={`/flags/${market.code}.svg`} alt="" />
        </span>
        {compact ? (
          <strong>{market.currency}</strong>
        ) : (
          <>
            <strong>{market.name}</strong>
            <span className="market-pill-currency">· prices in {market.currency}</span>
          </>
        )}
        <ChevronDown aria-hidden="true" className="market-pill-chevron" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            className="market-menu"
            role="listbox"
            aria-label="Choose your country"
            initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {markets.map((option) => (
              <li key={option.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={option.code === market.code}
                  className={option.code === market.code ? "is-active" : ""}
                  onClick={() => {
                    selectMarket(option.code);
                    setOpen(false);
                  }}
                >
                  <img src={`/flags/${option.code}.svg`} alt="" loading="lazy" />
                  <span>{option.name}</span>
                  <small>{option.currency}</small>
                  {option.code === market.code && <Check aria-hidden="true" />}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Two staggered rows of every other market, wired together like a circuit.
 * The selected country never appears here — it lives in the pill above.
 */
export function CountryFlagNetwork({
  selected,
  onSelect,
}: {
  selected: Market;
  onSelect: (code: string) => void;
}) {
  const others = markets.filter((option) => option.code !== selected.code);
  const rows = [others.slice(0, 6), others.slice(6)];

  return (
    <div className="country-network" aria-label="Markets we serve">
      <svg
        className="country-network-lines"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path className="network-track" d="M0 22H100" />
        <path className="network-track" d="M9 78H91" />
        <path className="network-track" d="M3 22V78" />
        <path className="network-pulse" d="M0 22H100" />
        <path className="network-pulse is-return" d="M91 78H9" />
      </svg>
      <span className="network-node" style={{ left: "3%", top: "22%" }} aria-hidden="true" />
      <span className="network-node" style={{ left: "97%", top: "22%" }} aria-hidden="true" />
      <span className="network-node" style={{ left: "9%", top: "78%" }} aria-hidden="true" />
      <span className="network-node" style={{ left: "91%", top: "78%" }} aria-hidden="true" />
      {rows.map((row, rowIndex) => (
        <ul
          className={`network-row${rowIndex === 1 ? " is-offset" : ""}`}
          key={`row-${rowIndex}`}
        >
          {row.map((option) => (
            <li key={option.code}>
              <button
                type="button"
                className="network-flag"
                onClick={() => onSelect(option.code)}
                title={`${option.name} · ${option.currency}`}
                aria-label={`Show ${option.name} prices in ${option.currency}`}
              >
                <img src={`/flags/${option.code}.svg`} alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
