import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  MONITOR_TICK_MS,
  QUALITY_SETTLE_MS,
  REQUEST_TIMEOUT_MS,
  REQUEST_WINDOW_MS,
  RESTORED_MESSAGE_MS,
  SLOW_RESPONSE_MS,
} from "../loading.constants";
import type {
  ConnectionHints,
  NetworkEvidence,
  NetworkInformationLike,
  NetworkQuality,
  NetworkSnapshot,
  RequestTelemetry,
} from "../loading.types";
import {
  EMPTY_CONNECTION_HINTS,
  EMPTY_REQUEST_TELEMETRY,
  buildNetworkSnapshot,
  readConnectionHints,
} from "../network/network-quality";

type MonitorState = {
  online: boolean;
  hints: ConnectionHints;
  telemetry: RequestTelemetry;
  restoredUntil: number;
};

export type UseNetworkMonitorOptions = {
  /** True while a loading overlay is visible. */
  active: boolean;
  /** Epoch ms when the current loading pass started. */
  startedAt: number;
};

export type UseNetworkMonitorResult = {
  snapshot: NetworkSnapshot;
  retry: () => void;
};

function trimTimestamps(timestamps: readonly number[], now: number): number[] {
  return timestamps.filter((timestamp) => now - timestamp <= REQUEST_WINDOW_MS);
}

function getConnection(): NetworkInformationLike | null {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as Navigator & { connection?: NetworkInformationLike };
  return nav.connection ?? null;
}

function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException) return error.name === "AbortError";
  return error instanceof Error && error.name === "AbortError";
}

const INITIAL_STATE: MonitorState = {
  online: true,
  hints: EMPTY_CONNECTION_HINTS,
  telemetry: EMPTY_REQUEST_TELEMETRY,
  restoredUntil: 0,
};

/**
 * Monitors browser connectivity hints, online/offline events and real request
 * outcomes. It never blocks or retries application requests itself; it only
 * observes them and turns the evidence into a stable UI snapshot.
 */
export function useNetworkMonitor({
  active,
  startedAt,
}: UseNetworkMonitorOptions): UseNetworkMonitorResult {
  const [monitor, setMonitor] = useState<MonitorState>(INITIAL_STATE);
  const [now, setNow] = useState(0);
  const [stableQuality, setStableQuality] = useState<NetworkQuality>("good");
  const mountedRef = useRef(false);
  const initialHintsSettledRef = useRef(false);
  const timeoutTimersRef = useRef<Set<number>>(new Set());

  const bumpNow = useCallback(() => {
    setNow(Date.now());
  }, []);

  // Browser events + Network Information hints.
  useEffect(() => {
    mountedRef.current = true;
    const nav = typeof navigator === "undefined" ? null : navigator;
    const connection = getConnection();

    const applyHints = () => {
      if (!mountedRef.current) return;
      setMonitor((prev) => ({
        ...prev,
        hints: readConnectionHints(connection),
      }));
      bumpNow();
    };

    const initialOnline = nav ? nav.onLine : true;
    const initialHints = readConnectionHints(connection);
    setMonitor((prev) => ({
      ...prev,
      online: initialOnline,
      hints: initialHints,
    }));

    if (!initialHintsSettledRef.current) {
      initialHintsSettledRef.current = true;
      const probe = buildNetworkSnapshot({
        online: initialOnline,
        hints: initialHints,
        telemetry: EMPTY_REQUEST_TELEMETRY,
        loadingDurationMs: 0,
        restoredUntil: 0,
        now: Date.now(),
      });
      setStableQuality(probe.quality);
    }

    const handleOffline = () => {
      if (!mountedRef.current) return;
      setMonitor((prev) => ({
        ...prev,
        online: false,
        hints: readConnectionHints(connection),
        restoredUntil: 0,
      }));
      bumpNow();
    };

    const handleOnline = () => {
      if (!mountedRef.current) return;
      const timestamp = Date.now();
      setMonitor((prev) => ({
        ...prev,
        online: true,
        hints: readConnectionHints(connection),
        restoredUntil: timestamp + RESTORED_MESSAGE_MS,
      }));
      setNow(timestamp);
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    connection?.addEventListener?.("change", applyHints);

    return () => {
      mountedRef.current = false;
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      connection?.removeEventListener?.("change", applyHints);
    };
  }, [bumpNow]);

  // Observe real fetch timing/failures without altering request behaviour.
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.fetch !== "function") return;
    const originalFetch = window.fetch.bind(window);
    const timers = timeoutTimersRef.current;

    const recordResponse = (durationMs: number) => {
      if (!mountedRef.current) return;
      const timestamp = Date.now();
      setMonitor((prev) => {
        const telemetry = prev.telemetry;
        const slowResponseTimestamps = trimTimestamps(
          durationMs >= SLOW_RESPONSE_MS
            ? [...telemetry.slowResponseTimestamps, timestamp]
            : telemetry.slowResponseTimestamps,
          timestamp,
        );
        return {
          ...prev,
          telemetry: {
            ...telemetry,
            failureTimestamps: trimTimestamps(telemetry.failureTimestamps, timestamp),
            timedOutTimestamps: trimTimestamps(telemetry.timedOutTimestamps, timestamp),
            slowResponseTimestamps,
            failureStreak: 0,
            lastSuccessAt: timestamp,
            lastDurationMs: durationMs,
            totalObserved: telemetry.totalObserved + 1,
          },
        };
      });
      bumpNow();
    };

    const recordNetworkFailure = () => {
      if (!mountedRef.current) return;
      const timestamp = Date.now();
      const browserOffline = typeof navigator !== "undefined" && navigator.onLine === false;
      setMonitor((prev) => {
        const telemetry = prev.telemetry;
        return {
          ...prev,
          online: browserOffline ? false : prev.online,
          telemetry: {
            ...telemetry,
            failureTimestamps: trimTimestamps(
              [...telemetry.failureTimestamps, timestamp],
              timestamp,
            ),
            timedOutTimestamps: trimTimestamps(telemetry.timedOutTimestamps, timestamp),
            slowResponseTimestamps: trimTimestamps(telemetry.slowResponseTimestamps, timestamp),
            failureStreak: telemetry.failureStreak + 1,
            totalObserved: telemetry.totalObserved + 1,
          },
        };
      });
      bumpNow();
    };

    const recordTimeout = () => {
      if (!mountedRef.current) return;
      const timestamp = Date.now();
      setMonitor((prev) => {
        const telemetry = prev.telemetry;
        return {
          ...prev,
          telemetry: {
            ...telemetry,
            failureTimestamps: trimTimestamps(telemetry.failureTimestamps, timestamp),
            slowResponseTimestamps: trimTimestamps(telemetry.slowResponseTimestamps, timestamp),
            timedOutTimestamps: trimTimestamps(
              [...telemetry.timedOutTimestamps, timestamp],
              timestamp,
            ),
          },
        };
      });
      bumpNow();
    };

    const wrappedFetch: typeof window.fetch = async (input, init) => {
      const startedAtRequest = Date.now();
      let didTimeOut = false;
      const timeoutTimer = window.setTimeout(() => {
        timers.delete(timeoutTimer);
        didTimeOut = true;
        recordTimeout();
      }, REQUEST_TIMEOUT_MS);
      timers.add(timeoutTimer);

      try {
        const response = await originalFetch(input, init);
        window.clearTimeout(timeoutTimer);
        timers.delete(timeoutTimer);
        recordResponse(Date.now() - startedAtRequest);
        return response;
      } catch (error) {
        window.clearTimeout(timeoutTimer);
        timers.delete(timeoutTimer);
        const signal = init?.signal;
        const aborted = signal?.aborted === true || isAbortError(error);
        if (!aborted && !didTimeOut) {
          recordNetworkFailure();
        } else if (aborted) {
          // A caller-cancelled request is not evidence of a poor connection.
          bumpNow();
        }
        throw error;
      }
    };

    window.fetch = wrappedFetch;

    return () => {
      if (window.fetch === wrappedFetch) window.fetch = originalFetch;
      for (const timer of timers) window.clearTimeout(timer);
      timers.clear();
    };
  }, [bumpNow]);

  // Refresh duration-based copy while the overlay is visible.
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), MONITOR_TICK_MS);
    return () => window.clearInterval(interval);
  }, [active, startedAt]);

  const evidence = useMemo<NetworkEvidence>(() => {
    const currentTime = now || Date.now();
    return {
      online: monitor.online,
      hints: monitor.hints,
      telemetry: monitor.telemetry,
      loadingDurationMs: active ? Math.max(0, currentTime - startedAt) : 0,
      restoredUntil: monitor.restoredUntil,
      now: currentTime,
    };
  }, [active, monitor, now, startedAt]);

  const rawSnapshot = useMemo(() => buildNetworkSnapshot(evidence), [evidence]);
  const rawQuality = rawSnapshot.quality;

  // Debounce hint-driven quality changes; offline/restored transitions are
  // immediate and repeated failures are already aggregated in the evidence.
  useEffect(() => {
    if (!active) {
      setStableQuality(rawQuality);
      return;
    }
    if (rawQuality === stableQuality) return;
    const immediate =
      rawQuality === "offline" ||
      stableQuality === "offline" ||
      rawSnapshot.restored ||
      rawSnapshot.source === "measured";
    const delay = immediate ? 0 : QUALITY_SETTLE_MS;
    const timer = window.setTimeout(() => setStableQuality(rawQuality), delay);
    return () => window.clearTimeout(timer);
  }, [active, rawQuality, rawSnapshot.restored, rawSnapshot.source, stableQuality]);

  const snapshot = useMemo(
    () => buildNetworkSnapshot(evidence, stableQuality),
    [evidence, stableQuality],
  );

  const retry = useCallback(() => {
    if (typeof window === "undefined") return;
    window.location.reload();
  }, []);

  return { snapshot, retry };
}
