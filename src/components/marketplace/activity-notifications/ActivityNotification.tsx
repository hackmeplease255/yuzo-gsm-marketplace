import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Service } from "@/lib/marketplace";
import { ActivityNotificationCard } from "./components/ActivityNotificationCard";
import { useActivityNotifications } from "./hooks/use-activity-notifications";
import styles from "./styles/ActivityNotification.module.css";

/**
 * Homepage notification stack: one card at a time, genuine completed activity
 * interleaved with catalogue highlights, hidden during dialogs/checkout/loading.
 */
export function ActivityNotification({ services }: { services: Service[] }) {
  const { current, visible, dismiss } = useActivityNotifications(services);
  const reduced = useReducedMotion();

  return (
    <div className={styles["layer"]}>
      <AnimatePresence mode="wait" initial={false}>
        {visible && current && (
          <motion.div
            key={current.id}
            className={styles["motion"]}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            initial={reduced ? false : { opacity: 0, x: -22, y: 10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, x: -22, y: 8, transition: { duration: 0.3 } }
            }
            transition={reduced ? { duration: 0 } : { duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          >
            <ActivityNotificationCard item={current} onDismiss={dismiss} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
