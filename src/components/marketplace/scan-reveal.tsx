import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Reference-style section reveal: when the block enters the viewport a thin
 * gold scan line sweeps down over it while a soft navy veil lifts from the
 * bottom, then the heading and cards rise into place.
 *
 * Everything is progressive enhancement — without JS, or with reduced motion,
 * the content is simply visible. The veil and line are purely decorative and
 * never intercept pointer events.
 */
export function ScanReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion() ?? false;
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (reduced) return;
    const node = ref.current;
    if (!node) return;
    if (!("IntersectionObserver" in window)) {
      setRunning(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          setRunning(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <section
      ref={ref}
      className={`scan-reveal${running ? " is-scan" : ""}${className ? ` ${className}` : ""}`}
      style={{ "--scan-delay": `${delay}ms` } as CSSProperties}
    >
      <span className="scan-veil" aria-hidden="true" />
      <span className="scan-line" aria-hidden="true" />
      {children}
    </section>
  );
}
