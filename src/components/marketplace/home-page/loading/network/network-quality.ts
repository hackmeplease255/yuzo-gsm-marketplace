import {
  DOWNLINK_MODERATE_MBPS,
  DOWNLINK_POOR_MBPS,
  LOADING_MESSAGES,
  REQUEST_WINDOW_MS,
  RETRY_AFTER_MS,
  RTT_MODERATE_MS,
  RTT_POOR_MS,
  SLOW_SERVER_WAIT_MS,
} from "../loading.constants";
import type {
  ConnectionHints,
  LoadingSignal,
  NetworkEvidence,
  NetworkEvidenceSource,
  NetworkInformationLike,
  NetworkQuality,
  NetworkSnapshot,
  RequestTelemetry,
} from "../loading.types";

export const EMPTY_CONNECTION_HINTS: ConnectionHints = {
  effectiveType: null,
  downlink: null,
  rtt: null,
  saveData: false,
};

export const EMPTY_REQUEST_TELEMETRY: RequestTelemetry = {
  failureTimestamps: [],
  failureStreak: 0,
  slowResponseTimestamps: [],
  timedOutTimestamps: [],
  lastSuccessAt: null,
  lastDurationMs: null,
  totalObserved: 0,
};

/** Quality ordered from worst to best; used to pick the most conservative hint. */
const QUALITY_RANK: Record<NetworkQuality, number> = {
  offline: -1,
  poor: 0,
  moderate: 1,
  good: 2,
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Read the browser's Network Information hints without inventing missing values. */
export function readConnectionHints(connection?: NetworkInformationLike | null): ConnectionHints {
  if (!connection) return { ...EMPTY_CONNECTION_HINTS };

  const effectiveType =
    typeof connection.effectiveType === "string" && connection.effectiveType.trim()
      ? connection.effectiveType.trim().toLowerCase()
      : null;
  const downlink = isFiniteNumber(connection.downlink) ? connection.downlink : null;
  const rtt = isFiniteNumber(connection.rtt) ? connection.rtt : null;

  return {
    effectiveType,
    downlink,
    rtt,
    saveData: connection.saveData === true,
  };
}

export function hasConnectionHints(hints: ConnectionHints): boolean {
  return (
    hints.effectiveType !== null || hints.downlink !== null || hints.rtt !== null || hints.saveData
  );
}

/**
 * Classify only from the browser's Network Information API.
 * When no hint exists we return "good" with source "fallback" rather than
 * fabricating a speed.
 */
export function classifyConnectionHints(hints: ConnectionHints): {
  quality: NetworkQuality;
  source: NetworkEvidenceSource;
} {
  if (!hasConnectionHints(hints)) {
    return { quality: "good", source: "fallback" };
  }

  const candidates: NetworkQuality[] = [];

  if (hints.effectiveType === "slow-2g" || hints.effectiveType === "2g") {
    candidates.push("poor");
  } else if (hints.effectiveType === "3g") {
    candidates.push("moderate");
  } else if (hints.effectiveType === "4g" || hints.effectiveType === "5g") {
    candidates.push("good");
  }

  if (hints.downlink !== null) {
    if (hints.downlink < DOWNLINK_POOR_MBPS) candidates.push("poor");
    else if (hints.downlink < DOWNLINK_MODERATE_MBPS) candidates.push("moderate");
    else candidates.push("good");
  }

  if (hints.rtt !== null) {
    if (hints.rtt >= RTT_POOR_MS) candidates.push("poor");
    else if (hints.rtt >= RTT_MODERATE_MS) candidates.push("moderate");
    else candidates.push("good");
  }

  if (hints.saveData) {
    candidates.push("moderate");
  }

  if (candidates.length === 0) {
    return { quality: "good", source: "fallback" };
  }

  let worst = candidates[0] ?? "good";
  for (const candidate of candidates) {
    if (QUALITY_RANK[candidate] < QUALITY_RANK[worst]) worst = candidate;
  }

  return { quality: worst, source: "browser" };
}

export function countRecent(
  timestamps: readonly number[],
  now: number,
  windowMs = REQUEST_WINDOW_MS,
): number {
  let count = 0;
  for (const timestamp of timestamps) {
    if (now - timestamp <= windowMs) count += 1;
  }
  return count;
}

function moderateBars(hints: ConnectionHints): 2 | 3 {
  if (hints.saveData) return 2;
  if (hints.downlink !== null && hints.downlink < 1) return 2;
  if (hints.effectiveType === "3g" && (hints.rtt ?? 0) >= 650) return 2;
  return 3;
}

function signalFor(quality: NetworkQuality, restored: boolean): LoadingSignal {
  return restored ? "restored" : quality;
}

function messageFor(
  quality: NetworkQuality,
  restored: boolean,
  slowServer: boolean,
): { message: string; messageKey: string } {
  if (restored) {
    return { message: LOADING_MESSAGES.restored, messageKey: "restored" };
  }
  if (quality === "offline") {
    return { message: LOADING_MESSAGES.offline, messageKey: "offline" };
  }
  if (quality === "poor") {
    return { message: LOADING_MESSAGES.poor, messageKey: "poor" };
  }
  if (quality === "moderate") {
    return { message: LOADING_MESSAGES.moderate, messageKey: "moderate" };
  }
  if (slowServer) {
    return { message: LOADING_MESSAGES.slowServer, messageKey: "slow-server" };
  }
  return { message: LOADING_MESSAGES.good, messageKey: "good" };
}

/**
 * Turn all available evidence into one stable UI snapshot.
 *
 * - Browser hints describe the user's last-mile connection.
 * - Repeated network-level failures/timeouts describe an unstable connection;
 *   a single temporary failure never changes the state.
 * - A slow server response alone keeps the connection classified as good and
 *   only changes the waiting copy after a delay.
 */
export function buildNetworkSnapshot(
  evidence: NetworkEvidence,
  stableQuality?: NetworkQuality,
): NetworkSnapshot {
  const { now, online, hints, telemetry } = evidence;
  const hintResult = classifyConnectionHints(hints);
  const recentFailures = countRecent(telemetry.failureTimestamps, now);
  const recentSlow = countRecent(telemetry.slowResponseTimestamps, now);
  const recentTimeouts = countRecent(telemetry.timedOutTimestamps, now);

  const restored = online && now < evidence.restoredUntil;
  const unstable =
    online && ((telemetry.failureStreak >= 2 && recentFailures >= 2) || recentFailures >= 3);

  let quality: NetworkQuality;
  if (!online) quality = "offline";
  else if (unstable) quality = "poor";
  else if (stableQuality) quality = stableQuality;
  else quality = hintResult.quality;
  if (restored) quality = "good";

  const slowServer =
    online &&
    !restored &&
    !unstable &&
    quality === "good" &&
    evidence.loadingDurationMs >= SLOW_SERVER_WAIT_MS;

  const showRetry =
    !online ||
    (evidence.loadingDurationMs >= RETRY_AFTER_MS &&
      (quality === "poor" ||
        slowServer ||
        (quality === "moderate" && recentTimeouts > 0) ||
        recentTimeouts >= 2));

  const signal = signalFor(quality, restored);
  const { message, messageKey } = messageFor(quality, restored, slowServer);
  const bars: NetworkSnapshot["bars"] = restored
    ? 4
    : quality === "offline"
      ? 0
      : quality === "poor"
        ? 1
        : quality === "moderate"
          ? moderateBars(hints)
          : 4;

  let source: NetworkEvidenceSource = hintResult.source;
  if (unstable) source = "measured";
  if (!online) source = "browser";

  return {
    quality,
    signal,
    bars,
    message,
    messageKey,
    showRetry,
    online,
    restored,
    slowServer,
    source,
    loadingDurationMs: evidence.loadingDurationMs,
  };
}

/** Evaluate without an external hysteresis hint. */
export function evaluateNetworkQuality(evidence: NetworkEvidence): NetworkSnapshot {
  return buildNetworkSnapshot(evidence);
}

/** Convenience guard used by the provider when deciding whether an error is critical. */
export function isCriticalNetworkFailure(snapshot: NetworkSnapshot): boolean {
  return (
    snapshot.quality === "offline" || snapshot.quality === "poor" || snapshot.source === "measured"
  );
}
