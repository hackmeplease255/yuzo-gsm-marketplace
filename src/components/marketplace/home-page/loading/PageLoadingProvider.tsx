import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";

import "./loading.css";
import { LoadingOverlay } from "./components/LoadingOverlay";
import { useNetworkMonitor } from "./hooks/use-network-monitor";
import {
  INITIAL_MAX_MS,
  INITIAL_MIN_VISIBLE_MS,
  INITIAL_REDUCED_VISIBLE_MS,
  LOADING_HANDOFF_EVENT,
  MANUAL_MAX_MS,
  OVERLAY_EXIT_MS,
  REDUCED_EXIT_MS,
  ROUTE_MAX_MS,
  ROUTE_MIN_VISIBLE_MS,
  ROUTE_REDUCED_SHOW_DELAY_MS,
  ROUTE_SHOW_DELAY_MS,
} from "./loading.constants";
import type { LoadingReason } from "./loading.types";

type OverlayPhase = "visible" | "leaving" | "hidden";

export type PageLoadingContextValue = {
  /** Show the overlay for an important manual/data load. */
  beginLoading: (reason?: LoadingReason) => void;
  /** Release a loading reason; the overlay exits when none remain. */
  endLoading: (reason?: LoadingReason) => void;
  /** Reload the page for critical failures. */
  retry: () => void;
  active: boolean;
};

const PageLoadingContext = createContext<PageLoadingContextValue | null>(null);

export function usePageLoading(): PageLoadingContextValue {
  const context = useContext(PageLoadingContext);
  if (!context) {
    throw new Error("usePageLoading must be used inside PageLoadingProvider");
  }
  return context;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function exitDuration(): number {
  return prefersReducedMotion() ? REDUCED_EXIT_MS : OVERLAY_EXIT_MS;
}

export function PageLoadingProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const routerStatus = useRouterState({ select: (state) => state.status });

  const [phase, setPhase] = useState<OverlayPhase>("visible");
  const phaseRef = useRef<OverlayPhase>("visible");
  // The server renders the lightweight BootLoadingLayer instead of this
  // overlay. Render the provider's overlay only after mount so hydration
  // markup matches and the boot layer can hand over without a duplicate.
  const [overlayReady, setOverlayReady] = useState(false);
  const reasonsRef = useRef<Set<LoadingReason>>(new Set<LoadingReason>(["initial"]));
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const startedAtRef = useRef(startedAt);

  const timersRef = useRef<{
    initialHide?: number;
    initialHard?: number;
    routeShow?: number;
    routeMax?: number;
    routeHide?: number;
    manualMax?: number;
    exit?: number;
  }>({});

  const clearTimer = useCallback(
    (
      key:
        | "initialHide"
        | "initialHard"
        | "routeShow"
        | "routeMax"
        | "routeHide"
        | "manualMax"
        | "exit",
    ) => {
      const id = timersRef.current[key];
      if (id !== undefined) {
        window.clearTimeout(id);
        delete timersRef.current[key];
      }
    },
    [],
  );

  const updatePhase = useCallback((next: OverlayPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const showOverlay = useCallback(
    (reason: LoadingReason) => {
      reasonsRef.current.add(reason);
      clearTimer("exit");
      if (phaseRef.current !== "visible") {
        const now = Date.now();
        startedAtRef.current = now;
        setStartedAt(now);
        updatePhase("visible");
      }
    },
    [clearTimer, updatePhase],
  );

  const hideReason = useCallback(
    (reason: LoadingReason) => {
      reasonsRef.current.delete(reason);
      if (reasonsRef.current.size > 0) return;
      if (phaseRef.current !== "visible") return;
      clearTimer("exit");
      updatePhase("leaving");
      timersRef.current.exit = window.setTimeout(() => {
        delete timersRef.current.exit;
        updatePhase("hidden");
      }, exitDuration());
    },
    [clearTimer, updatePhase],
  );

  // Start tracking network evidence as soon as the provider mounts.
  const active = phase !== "hidden";
  const { snapshot, retry } = useNetworkMonitor({ active, startedAt });

  // Take over from the server-rendered boot layer once React is running.
  useEffect(() => {
    setOverlayReady(true);
    window.dispatchEvent(new Event(LOADING_HANDOFF_EVENT));
  }, []);

  // Lock page scrolling while the overlay is mounted (including exit fade).
  const scrollLocked = phase !== "hidden";
  useEffect(() => {
    if (!scrollLocked || typeof document === "undefined") return;
    const previousBody = document.body.style.overflow;
    const previousHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBody;
      document.documentElement.style.overflow = previousHtml;
    };
  }, [scrollLocked]);

  // Initial homepage/app load: hide when the document finishes loading, with
  // a short minimum and a hard cap so a hanging asset never traps the user.
  useEffect(() => {
    let settled = false;

    const finishInitial = () => {
      if (settled) return;
      settled = true;
      const reduced = prefersReducedMotion();
      const minimum = reduced ? INITIAL_REDUCED_VISIBLE_MS : INITIAL_MIN_VISIBLE_MS;
      const elapsed = Date.now() - startedAtRef.current;
      const wait = Math.max(0, minimum - elapsed);
      clearTimer("initialHide");
      timersRef.current.initialHide = window.setTimeout(() => {
        delete timersRef.current.initialHide;
        hideReason("initial");
      }, wait);
    };

    if (document.readyState === "complete") {
      finishInitial();
    } else {
      window.addEventListener("load", finishInitial, { once: true });
    }

    timersRef.current.initialHard = window.setTimeout(() => {
      delete timersRef.current.initialHard;
      settled = true;
      clearTimer("initialHide");
      hideReason("initial");
    }, INITIAL_MAX_MS);

    return () => {
      window.removeEventListener("load", finishInitial);
      clearTimer("initialHide");
      clearTimer("initialHard");
    };
  }, [clearTimer, hideReason]);

  // Some critical failures can be surfaced by manual data loaders using the
  // context API. Keep the reason-based API available to the rest of the app.
  const beginLoading = useCallback(
    (reason: LoadingReason = "manual") => {
      showOverlay(reason);
      if (reason === "manual") {
        clearTimer("manualMax");
        timersRef.current.manualMax = window.setTimeout(() => {
          delete timersRef.current.manualMax;
          hideReason("manual");
        }, MANUAL_MAX_MS);
      }
    },
    [clearTimer, hideReason, showOverlay],
  );

  const endLoading = useCallback(
    (reason: LoadingReason = "manual") => {
      if (reason === "manual") clearTimer("manualMax");
      hideReason(reason);
    },
    [clearTimer, hideReason],
  );

  // Route navigation: only path changes trigger the overlay, and only when
  // the navigation takes long enough to be noticeable (prevents flicker).
  const finishRouteRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const reasons = reasonsRef.current;
    let routeActive = false;
    let routeToken = 0;

    const finishRoute = () => {
      if (!routeActive) return;
      routeActive = false;
      routeToken += 1;
      clearTimer("routeShow");
      clearTimer("routeMax");
      if (!reasons.has("route")) return;
      const minimum = prefersReducedMotion() ? 120 : ROUTE_MIN_VISIBLE_MS;
      const elapsed = Date.now() - startedAtRef.current;
      const wait = Math.max(0, minimum - elapsed);
      clearTimer("routeHide");
      timersRef.current.routeHide = window.setTimeout(() => {
        delete timersRef.current.routeHide;
        hideReason("route");
      }, wait);
      finishRouteRef.current = null;
    };

    finishRouteRef.current = finishRoute;

    const startRoute = () => {
      routeActive = true;
      routeToken += 1;
      const token = routeToken;
      clearTimer("routeShow");
      clearTimer("routeMax");
      clearTimer("routeHide");
      const delay = prefersReducedMotion() ? ROUTE_REDUCED_SHOW_DELAY_MS : ROUTE_SHOW_DELAY_MS;

      timersRef.current.routeShow = window.setTimeout(() => {
        delete timersRef.current.routeShow;
        if (!routeActive || routeToken !== token) return;
        showOverlay("route");
        timersRef.current.routeMax = window.setTimeout(() => {
          delete timersRef.current.routeMax;
          if (routeActive && routeToken === token) finishRoute();
        }, ROUTE_MAX_MS);
      }, delay);
    };

    const unsubscribeBeforeLoad = router.subscribe("onBeforeLoad", (event) => {
      if (event.pathChanged) startRoute();
    });
    const unsubscribeResolved = router.subscribe("onResolved", () => finishRoute());
    const unsubscribeLoad = router.subscribe("onLoad", () => finishRoute());

    return () => {
      unsubscribeBeforeLoad();
      unsubscribeResolved();
      unsubscribeLoad();
      finishRouteRef.current = null;
      clearTimer("routeShow");
      clearTimer("routeMax");
      clearTimer("routeHide");
      reasons.delete("route");
    };
  }, [clearTimer, hideReason, router, showOverlay]);

  // Fallback: when the router becomes idle, release any route reason even if
  // an event was missed (error boundaries, cancelled transitions, etc.).
  useEffect(() => {
    if (routerStatus === "idle") {
      finishRouteRef.current?.();
    }
  }, [routerStatus]);

  // Clear all timers on provider unmount.
  useEffect(
    () => () => {
      for (const key of [
        "initialHide",
        "initialHard",
        "routeShow",
        "routeMax",
        "routeHide",
        "manualMax",
        "exit",
      ] as const) {
        const id = timersRef.current[key];
        if (id !== undefined) window.clearTimeout(id);
      }
    },
    [],
  );

  const contextValue = useMemo<PageLoadingContextValue>(
    () => ({ beginLoading, endLoading, retry, active }),
    [active, beginLoading, endLoading, retry],
  );

  return (
    <PageLoadingContext.Provider value={contextValue}>
      {children}
      {phase !== "hidden" && overlayReady && (
        <LoadingOverlay snapshot={snapshot} leaving={phase === "leaving"} onRetry={retry} />
      )}
    </PageLoadingContext.Provider>
  );
}
