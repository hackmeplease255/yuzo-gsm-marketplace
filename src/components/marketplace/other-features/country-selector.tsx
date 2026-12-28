import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { markets, type Market } from "@/lib/markets";
import { useMarket } from "./market-provider";

const MENU_GAP = 8;
const MENU_PAD = 12;
const MENU_WIDTH = 250;
const MENU_MAX_HEIGHT = 460;

/**
 * The hero clips its decorative circuit board with `overflow: clip`, which also
 * cut off the country menu below ~5 rows. The hero menu is therefore portalled
 * to <body> with viewport-fixed coordinates, and it flips above the pill when
 * there is not enough room below it.
 */
type MenuPlacement = {
  position: "fixed";
  left: number;
  top: number | "auto";
  bottom: number | "auto";
  width: number;
  maxHeight: number;
};

type AnchorRef = { current: HTMLElement | null };

function measurePlacement(pill: HTMLElement): MenuPlacement {
  const rect = pill.getBoundingClientRect();
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  const width = Math.min(MENU_WIDTH, viewW - MENU_PAD * 2);
  const left = Math.min(
    Math.max(MENU_PAD, rect.left),
    Math.max(MENU_PAD, viewW - width - MENU_PAD),
  );
  const below = viewH - rect.bottom - MENU_GAP - MENU_PAD;
  const above = rect.top - MENU_GAP - MENU_PAD;
  const openUp = below < 260 && above > below;
  const maxHeight = Math.min(MENU_MAX_HEIGHT, Math.max(140, openUp ? above : below));
  if (openUp) {
    return {
      position: "fixed",
      left,
      bottom: viewH - rect.top + MENU_GAP,
      top: "auto",
      width,
      maxHeight,
    };
  }
  return {
    position: "fixed",
    left,
    top: rect.bottom + MENU_GAP,
    bottom: "auto",
    width,
    maxHeight,
  };
}

/** Shared open/close, outside-click and fixed-placement logic for the market menu. */
function useMarketMenu(compact: boolean, anchorRef: AnchorRef) {
  const [open, setOpen] = useState(false);
  const [portalReady, setPortalReady] = useState(false);
  const [placement, setPlacement] = useState<MenuPlacement | null>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();

  const syncPlacement = useCallback(() => {
    const pill = anchorRef.current;
    if (!pill) return;
    const next = measurePlacement(pill);
    setPlacement((prev) =>
      prev &&
      prev.left === next.left &&
      prev.top === next.top &&
      prev.bottom === next.bottom &&
      prev.width === next.width &&
      prev.maxHeight === next.maxHeight
        ? prev
        : next,
    );
  }, [anchorRef]);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      const target = event.target as Node;
      if (!anchorRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    // The hero settles for a few frames after load and scrolling moves the pill,
    // so keep the fixed menu pinned to the pill until it closes.
    let frame = 0;
    if (!compact) {
      const track = () => {
        syncPlacement();
        frame = requestAnimationFrame(track);
      };
      frame = requestAnimationFrame(track);
    }
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
      cancelAnimationFrame(frame);
    };
  }, [open, compact, syncPlacement, anchorRef]);

  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }
    if (!compact) {
      syncPlacement();
      setPortalReady(true);
    }
    setOpen(true);
  }

  return { open, setOpen, portalReady, placement, menuRef, reduced, toggleMenu };
}

function MarketMenu({
  open,
  onClose,
  compact,
  placement,
  menuRef,
  reduced,
}: {
  open: boolean;
  onClose: () => void;
  compact: boolean;
  placement: MenuPlacement | null;
  menuRef: React.RefObject<HTMLUListElement | null>;
  reduced: boolean | null;
}) {
  const { market, selectMarket } = useMarket();
  return (
    <AnimatePresence>
      {open && (
        <motion.ul
          ref={menuRef}
          className={`market-menu${compact ? "" : " market-menu-floating"}`}
          style={compact || !placement ? {} : placement}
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
                  onClose();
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
  );
}

/** Selected country pill for the compact sticky navbar selector. */
export function MarketSelector({ compact = false }: { compact?: boolean }) {
  const { market } = useMarket();
  const pillRef = useRef<HTMLButtonElement>(null);
  const { open, setOpen, portalReady, placement, menuRef, reduced, toggleMenu } = useMarketMenu(
    compact,
    pillRef,
  );
  const menu = (
    <MarketMenu
      open={open}
      onClose={() => setOpen(false)}
      compact={compact}
      placement={placement}
      menuRef={menuRef}
      reduced={reduced}
    />
  );

  return (
    <div className={`market-selector${compact ? " nav-market" : ""}`}>
      <button
        ref={pillRef}
        type="button"
        className={`market-pill${compact ? " market-pill-compact" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country: ${market.name}, prices in ${market.currency}. Change country`}
        onClick={toggleMenu}
      >
        <span className="market-pill-flag" aria-hidden="true">
          <img src={`/flags/${market.code}.svg`} alt="" />
        </span>
        {compact ? (
          <>
            <strong>{market.currency}</strong>
            <ChevronDown aria-hidden="true" className="market-pill-chevron" />
          </>
        ) : (
          <span className="market-pill-label">
            <strong>{market.name}</strong>{" "}
            <span className="market-pill-currency">· prices in {market.currency}</span>
          </span>
        )}
      </button>
      {compact || !portalReady ? menu : createPortal(menu, document.body)}
    </div>
  );
}

/** Hero visitor pill, matching the reference's .nx-visitor capsule. */
export function HeroMarketSelector() {
  const { market } = useMarket();
  const pillRef = useRef<HTMLButtonElement>(null);
  const { open, setOpen, portalReady, placement, menuRef, reduced, toggleMenu } = useMarketMenu(
    false,
    pillRef,
  );
  const menu = (
    <MarketMenu
      open={open}
      onClose={() => setOpen(false)}
      compact={false}
      placement={placement}
      menuRef={menuRef}
      reduced={reduced}
    />
  );

  return (
    <>
      <button
        ref={pillRef}
        type="button"
        className="nx-visitor"
        title={`Prices shown in your currency — change country (${market.name})`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country: ${market.name}, prices in ${market.currency}. Change country`}
        onClick={toggleMenu}
      >
        <span
          className="nx-fl"
          style={{ backgroundImage: `url(/flags/${market.code}.svg)` }}
          aria-hidden="true"
        />
        <span>
          <b>{market.name}</b>
          <span className="nx-visitor-cur"> · prices in {market.currency}</span>
        </span>
      </button>
      {portalReady ? createPortal(menu, document.body) : null}
    </>
  );
}

/**
 * The countries we serve, wired in a row along a circuit trace like the
 * reference hero: the visitor pill feeds a gold elbow into a single wire, and
 * every other market sits in a box above or below it. A light travels the wire
 * and each box's ring and via light up as it passes. The selected country is
 * never repeated here — it lives in the pill above.
 */
export function CountryFlagNetwork({
  selected,
  onSelect,
}: {
  selected: Market;
  onSelect: (code: string) => void;
}) {
  const others = markets.filter((option) => option.code !== selected.code);

  return (
    <div
      className="nx-band-bus"
      role="group"
      aria-label="Countries our customers top up from"
      data-band-bus=""
    >
      <span className="nx-bus-elbow" aria-hidden="true" />
      <span className="nx-bus-wire" aria-hidden="true" />
      <span className="nx-bus-track" aria-hidden="true">
        <span className="nx-bus-move">
          <span className="nx-bus-sig" />
        </span>
      </span>
      <ul className="nx-bus-pads">
        {others.map((option, index) => (
          <li
            key={option.code}
            className={`nx-bus-pad${index % 2 ? " is-down" : ""}`}
            style={
              {
                "--f": others.length > 1 ? Number((index / (others.length - 1)).toFixed(3)) : 0,
              } as CSSProperties
            }
            title={`${option.name} · ${option.currency}`}
          >
            <button
              type="button"
              className="nx-bus-box"
              onClick={() => onSelect(option.code)}
              aria-label={`Show ${option.name} prices in ${option.currency}`}
            >
              <span
                className="nx-fl"
                style={{ backgroundImage: `url(/flags/${option.code}.svg)` }}
                aria-hidden="true"
              />
              <span className="nx-bus-ring" aria-hidden="true" />
            </button>
            <span className="nx-bus-via" aria-hidden="true" />
          </li>
        ))}
      </ul>
    </div>
  );
}
