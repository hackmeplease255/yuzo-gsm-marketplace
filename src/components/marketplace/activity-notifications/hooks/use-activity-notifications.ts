import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type { Service } from "@/lib/marketplace";
import type { MarketplaceActivityItem } from "../activity-notification.types";
import {
  buildPromotionNotifications,
  getRecentMarketplaceActivity,
  interleaveActivityNotifications,
} from "../services/activity-notification.data";

const DISMISSED_KEY = "tfx-activity-notifications-dismissed";
const SHOWN_KEY = "tfx-activity-notifications-shown";
const START_DELAY_MS = 2200;
const HOLD_MS = 9000;
const GAP_MS = 550;

function readSessionSet(key: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return new Set(
      Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [],
    );
  } catch {
    return new Set();
  }
}

function writeSessionSet(key: string, values: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    // Bound the stored list so old notification ids cannot grow forever.
    window.sessionStorage.setItem(key, JSON.stringify(Array.from(values).slice(-120)));
  } catch {
    // Storage can be disabled; in-memory state still works for this page view.
  }
}

/**
 * True when a notification must stay hidden: another client route, loading
 * overlay, or any open modal/dialog (auth, quick order, drawer, assistant,
 * iCloud checker, checkout/payment dialogs).
 */
function isInteractionBlocked(): boolean {
  if (typeof document === "undefined" || typeof window === "undefined") return true;
  if (window.location.pathname !== "/") return true;
  if (document.querySelector(".tf-loading")) return true;

  const dialogs = Array.from(
    document.querySelectorAll<HTMLElement>('[role="dialog"], [aria-modal="true"]'),
  );
  return dialogs.some((element) => {
    if (element.hasAttribute("inert") || element.getAttribute("aria-hidden") === "true")
      return false;
    const style = window.getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

/**
 * Owns notification rotation and session memory. Each eligible card is shown
 * at most once per browsing session; closed cards are remembered separately.
 * New genuine activity arriving later can still appear because its id is new.
 */
export function useActivityNotifications(services: Service[]) {
  const fetchActivity = useServerFn(getRecentMarketplaceActivity);
  const { data: realActivity = [] } = useQuery({
    queryKey: ["marketplace-activity-notifications"],
    queryFn: () => fetchActivity(),
    staleTime: 5 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const promotions = useMemo(() => buildPromotionNotifications(services), [services]);
  const queue = useMemo(
    () => interleaveActivityNotifications(realActivity, promotions),
    [realActivity, promotions],
  );

  const [dismissed, setDismissed] = useState<Set<string>>(() => readSessionSet(DISMISSED_KEY));
  const [shown, setShown] = useState<Set<string>>(() => readSessionSet(SHOWN_KEY));
  const [blocked, setBlocked] = useState(false);
  const [current, setCurrent] = useState<MarketplaceActivityItem | null>(null);
  const [visible, setVisible] = useState(false);
  const firstCardShownRef = useRef(false);

  useEffect(() => {
    const update = () => setBlocked(isInteractionBlocked());
    update();
    const interval = window.setInterval(update, 700);
    window.addEventListener("focus", update);
    window.addEventListener("blur", update);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", update);
      window.removeEventListener("blur", update);
    };
  }, []);

  const pending = useMemo(
    () =>
      queue.filter(
        (item) =>
          !dismissed.has(item.id) &&
          !shown.has(item.id) &&
          // Never allow the same card as the previous visible item twice.
          item.id !== current?.id,
      ),
    [queue, dismissed, shown, current?.id],
  );

  useEffect(() => {
    if (blocked) {
      if (visible) setVisible(false);
      return;
    }

    if (visible && current) {
      const hideTimer = window.setTimeout(() => setVisible(false), HOLD_MS);
      return () => window.clearTimeout(hideTimer);
    }

    const next = pending[0];
    if (!next && !current) return;
    if (!next) return;

    const delay = firstCardShownRef.current ? GAP_MS : START_DELAY_MS;
    const showTimer = window.setTimeout(() => {
      firstCardShownRef.current = true;
      setCurrent(next);
      setVisible(true);
      setShown((previous) => {
        if (previous.has(next.id)) return previous;
        const update = new Set(previous);
        update.add(next.id);
        writeSessionSet(SHOWN_KEY, update);
        return update;
      });
    }, delay);
    return () => window.clearTimeout(showTimer);
  }, [blocked, visible, current, pending]);

  const dismiss = useCallback(() => {
    setVisible(false);
    const id = current?.id;
    if (!id) return;
    setDismissed((previous) => {
      if (previous.has(id)) return previous;
      const update = new Set(previous);
      update.add(id);
      writeSessionSet(DISMISSED_KEY, update);
      return update;
    });
  }, [current?.id]);

  return { current, visible, dismiss };
}
