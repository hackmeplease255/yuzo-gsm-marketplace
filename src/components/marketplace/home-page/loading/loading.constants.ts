/** Timings, thresholds and copy for the loading experience. */

export const LOADING_MESSAGES = {
  good: "Your page is on the way.",
  moderate: "Still loading... Please wait.",
  poor: "Poor connection detected. Your page is taking longer to load.",
  offline: "No internet connection. Check your network and try again.",
  restored: "Connection restored. Finishing loading...",
  slowServer: "Still loading... Please wait.",
} as const;

/** Minimum time the initial overlay stays visible to avoid a flash. */
export const INITIAL_MIN_VISIBLE_MS = 680;
export const INITIAL_REDUCED_VISIBLE_MS = 300;

/** Hard caps so the overlay can never trap the user indefinitely. */
export const INITIAL_MAX_MS = 10_000;
export const ROUTE_MAX_MS = 12_000;
export const MANUAL_MAX_MS = 12_000;

/** Navigation overlay only appears when a route change takes longer than this. */
export const ROUTE_SHOW_DELAY_MS = 180;
export const ROUTE_REDUCED_SHOW_DELAY_MS = 60;

/** Once a route overlay appears, keep it visible long enough to feel intentional. */
export const ROUTE_MIN_VISIBLE_MS = 420;

/** Fade-out duration; CSS uses the same value for its transitions. */
export const OVERLAY_EXIT_MS = 360;

/** Connection quality is debounced so transient browser reports do not flicker. */
export const QUALITY_SETTLE_MS = 900;

/** How long a restored-connection message stays up. */
export const RESTORED_MESSAGE_MS = 2_800;

/** Overall loading duration before good-connection copy becomes a patient wait. */
export const SLOW_SERVER_WAIT_MS = 4_500;

/** Poor/offline states start offering a retry after this delay (offline is immediate). */
export const RETRY_AFTER_MS = 2_500;

/** Request telemetry thresholds. */
export const REQUEST_WINDOW_MS = 20_000;
export const REQUEST_TIMEOUT_MS = 12_000;
export const SLOW_RESPONSE_MS = 3_000;

/** Browser hint thresholds. */
export const DOWNLINK_POOR_MBPS = 0.5;
export const DOWNLINK_MODERATE_MBPS = 1.5;
export const RTT_POOR_MS = 1_000;
export const RTT_MODERATE_MS = 400;

/** Poll interval while the overlay is visible (for duration-based messages). */
export const MONITOR_TICK_MS = 500;

/** Exit transition disabled when the user prefers reduced motion. */
export const REDUCED_EXIT_MS = 40;

/** Event the loaded React provider dispatches when it takes over the boot layer. */
export const LOADING_HANDOFF_EVENT = "tfx:loading-handoff";

/** Failsafe so the server-rendered boot layer never stays in the DOM forever. */
export const BOOT_FALLBACK_MS = 15_000;
