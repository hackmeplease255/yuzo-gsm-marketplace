/** Shared types for the homepage loading system. */

export type NetworkQuality = "good" | "moderate" | "poor" | "offline";

/** Visual state used by the signal bars and copy. */
export type LoadingSignal = NetworkQuality | "restored";

export type NetworkEvidenceSource = "browser" | "measured" | "fallback";

export type LoadingReason = "initial" | "route" | "manual";

/** Minimal typing for the Chromium Network Information API. */
export type NetworkInformationLike = {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

export type ConnectionHints = {
  effectiveType: string | null;
  downlink: number | null;
  rtt: number | null;
  saveData: boolean;
};

export type RequestTelemetry = {
  /** Recent network-level failures (TypeError / failed fetch), newest last. */
  failureTimestamps: number[];
  /** Consecutive network-level failures, reset by any server response. */
  failureStreak: number;
  /** Recent responses slower than the slow-request threshold. */
  slowResponseTimestamps: number[];
  /** Requests still pending beyond the timeout threshold. */
  timedOutTimestamps: number[];
  lastSuccessAt: number | null;
  lastDurationMs: number | null;
  totalObserved: number;
};

export type NetworkEvidence = {
  online: boolean;
  hints: ConnectionHints;
  telemetry: RequestTelemetry;
  /** Milliseconds the current loading pass has been visible. */
  loadingDurationMs: number;
  /** Epoch ms until which the "Connection restored" state should remain. */
  restoredUntil: number;
  now: number;
};

export type NetworkSnapshot = {
  quality: NetworkQuality;
  signal: LoadingSignal;
  /** Illuminated bars: 0 offline, 1 poor, 2-3 moderate, 4 good/restored. */
  bars: 0 | 1 | 2 | 3 | 4;
  message: string;
  messageKey: string;
  showRetry: boolean;
  online: boolean;
  restored: boolean;
  slowServer: boolean;
  source: NetworkEvidenceSource;
  loadingDurationMs: number;
};

export type LoadingOverlayProps = {
  snapshot: NetworkSnapshot;
  leaving: boolean;
  onRetry: () => void;
  /** Marks the server-rendered boot layer that React hands over from. */
  boot?: boolean;
};
