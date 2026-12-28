import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const AFRICA =
  "M16.4 51.1L14.6 49.5L14.3 47.7L12.7 45.6L12.4 44.6L10.9 43.5L10.3 42.5L10.2 40.2L9.1 38.4L9.6 38.1L10.5 36.1L10.8 32.9L10.7 29.7L9.7 28.3L9.8 26.9L10.7 25.6L11.0 23.9L12.1 22.6L12.9 19.8L15.0 17.0L16.1 16.8L18.7 13.9L18.4 11.9L19.0 9.7L19.7 8.6L21.8 7.2L23.0 4.6L23.9 4.6L24.6 5.2L27.5 5.5L31.8 3.2L36.4 3.0L37.5 2.4L40.1 2.6L41.4 2.0L42.2 2.2L42.2 3.0L43.2 2.4L43.3 2.7L42.7 3.5L43.1 4.7L42.9 6.0L42.1 6.9L42.4 7.7L43.0 7.8L43.7 8.8L48.2 10.2L48.8 11.6L52.8 13.4L53.9 12.2L53.7 11.0L54.0 10.2L55.7 9.2L57.3 9.6L57.7 10.3L59.7 10.8L60.0 11.3L61.6 11.3L64.5 12.4L65.9 11.4L66.9 11.3L67.8 11.5L68.1 12.3L68.4 11.8L70.3 12.3L70.8 11.9L71.6 14.6L70.7 17.3L70.4 17.6L69.5 16.4L68.5 14.2L70.7 20.0L72.5 23.6L72.3 24.9L73.9 26.7L74.7 32.1L75.8 33.1L76.8 36.4L81.3 41.6L81.6 42.8L80.9 43.2L82.6 45.2L88.7 43.7L90.5 42.7L90.9 42.7L90.8 44.9L88.9 51.1L86.9 55.3L85.5 57.4L81.4 61.6L79.6 64.7L78.0 66.2L76.2 71.5L76.2 72.4L77.0 73.0L76.7 75.7L78.2 79.3L78.6 85.6L78.2 86.8L77.0 88.9L74.6 90.3L71.5 93.8L71.4 95.0L72.4 97.5L72.3 100.8L68.8 103.4L69.2 104.2L68.4 108.2L67.3 109.3L65.8 112.1L62.8 115.4L60.9 116.1L60.7 116.6L56.9 116.5L53.9 118.0L53.4 118.0L51.9 116.9L51.4 114.5L51.8 114.2L51.7 112.9L48.2 105.6L47.0 97.6L44.1 91.1L44.1 87.4L44.9 83.8L46.3 81.4L46.3 79.3L45.4 76.8L45.8 75.8L44.2 70.1L40.5 63.8L41.7 57.1L40.2 54.4L37.1 55.2L35.2 52.0L33.3 52.0L31.3 52.5L27.7 54.5L24.5 53.7L20.6 55.0L17.2 52.2ZM89.8 87.8L89.4 86.8L89.2 87.3L89.3 89.2L86.1 102.1L84.1 103.2L82.5 102.2L81.6 97.5L82.9 94.3L82.4 90.0L83.0 88.1L85.2 87.4L86.9 85.5L87.0 84.0L87.6 84.2L88.6 81.4L89.7 83.8L90.0 87.3Z";

export function Preloader() {
  const [done, setDone] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const start = Date.now();
    const min = reduced ? 0 : 600;
    const max = window.setTimeout(() => setDone(true), 1800);
    const previousBody = document.body.style.overflow;
    const previousHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    let timer = 0;

    function finish() {
      const wait = Math.max(0, min - (Date.now() - start));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setDone(true), wait);
    }

    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });

    return () => {
      window.removeEventListener("load", finish);
      window.clearTimeout(timer);
      window.clearTimeout(max);
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousHtml;
    };
  }, [reduced]);

  useEffect(() => {
    if (!done) return;
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  }, [done]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className="preloader"
          role="status"
          aria-live="polite"
          aria-label="Loading page"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0.2 : 1.05, ease: "easeInOut" }}
        >
          <div className="preloader-card">
            <span className={reduced ? "preloader-globe still" : "preloader-globe"}>
              <svg
                className="preloader-map"
                viewBox="1 -7 98 134"
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label="Africa"
              >
                <defs>
                  <pattern
                    id="preloader-grid"
                    width="4"
                    height="4"
                    patternUnits="userSpaceOnUse"
                    patternTransform="translate(0 0)"
                  >
                    <path d="M4 0H0V4" fill="none" stroke="currentColor" strokeWidth="0.55" />
                  </pattern>
                </defs>
                <path
                  d={AFRICA}
                  fill="url(#preloader-grid)"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <strong className="preloader-title">
              Loading
              <span className="preloader-dots-text" aria-hidden="true">
                ...
              </span>
            </strong>
            <span className="preloader-pill">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <rect x="1" y="10" width="2.4" height="5" rx="1" />
                <rect x="5" y="7" width="2.4" height="8" rx="1" />
                <rect x="9" y="4" width="2.4" height="11" rx="1" />
                <rect x="13" y="1" width="2.4" height="14" rx="1" />
              </svg>
              Your page is on the way
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
