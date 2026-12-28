import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

/** Shared scroll reveal wrapper for homepage sections. */
export function RevealSection({
  children,
  className,
}: {
  children: ReactNode;
  className: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.section
      className={className}
      initial={reduced ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.section>
  );
}
