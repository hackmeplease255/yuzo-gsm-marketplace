import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BellRing, CheckCircle2, X } from "lucide-react";
import styles from "./SocialProof.module.css";

/**
 * Clearly labelled demonstration data. No customer, order or wallet event is
 * invented as real: the card is marked as a preview in the UI.
 */
const events = [
  {
    code: "bi",
    text: "A customer from Burundi just topped up their account.",
    meta: "Account topped up",
  },
  {
    code: "tz",
    text: "A customer from Tanzania just rented UnlockTool.",
    meta: "Rental activated",
  },
  {
    code: "ke",
    text: "A customer from Kenya just ordered an IMEI check.",
    meta: "Order completed",
  },
  {
    code: "zm",
    text: "A customer from Zambia just bought Chimera Tool.",
    meta: "License delivered",
  },
];

/** Reference-style live activity card, bottom-left of the home page. */
export function SocialProof() {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [closed, setClosed] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (closed) return;
    const first = window.setTimeout(() => setVisible(true), 2400);
    let swap = 0;
    const cycle = window.setInterval(() => {
      setVisible(false);
      swap = window.setTimeout(() => {
        setIndex((current) => (current + 1) % events.length);
        setVisible(true);
      }, 550);
    }, 11000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(cycle);
      window.clearTimeout(swap);
    };
  }, [closed]);

  const event = events[index] ?? events[0]!;

  return (
    <AnimatePresence>
      {visible && !closed && (
        <motion.div
          className={`social-proof ${styles["card"]}`}
          role="status"
          initial={reduced ? false : { opacity: 0, x: -18, y: 10 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, x: -18, y: 10 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="social-proof-flag" aria-hidden="true">
            <img src={`/flags/${event.code}.svg`} alt="" />
          </span>
          <div className="social-proof-body">
            <span className="social-proof-demo">
              <BellRing size={9} /> Demo preview
            </span>
            <p>{event.text}</p>
            <small>
              <CheckCircle2 size={12} /> {event.meta} · example activity
            </small>
          </div>
          <button
            type="button"
            aria-label="Dismiss activity"
            onClick={() => setClosed(true)}
            className="social-proof-close"
          >
            <X size={14} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
