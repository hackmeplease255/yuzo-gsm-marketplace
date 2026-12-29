import { describe, expect, it } from "vitest";

import {
  LOADING_MESSAGES,
  REQUEST_WINDOW_MS,
  RETRY_AFTER_MS,
  SLOW_SERVER_WAIT_MS,
} from "../loading.constants";
import {
  EMPTY_CONNECTION_HINTS,
  EMPTY_REQUEST_TELEMETRY,
  buildNetworkSnapshot,
  classifyConnectionHints,
  evaluateNetworkQuality,
  readConnectionHints,
} from "./network-quality";
import type { NetworkEvidence, RequestTelemetry } from "../loading.types";

const NOW = 1_700_000_000_000;

function evidence(overrides: Partial<NetworkEvidence> = {}): NetworkEvidence {
  return {
    online: true,
    hints: { ...EMPTY_CONNECTION_HINTS },
    telemetry: { ...EMPTY_REQUEST_TELEMETRY },
    loadingDurationMs: 500,
    restoredUntil: 0,
    now: NOW,
    ...overrides,
  };
}

function telemetry(overrides: Partial<RequestTelemetry> = {}): RequestTelemetry {
  return { ...EMPTY_REQUEST_TELEMETRY, ...overrides };
}

describe("network quality classification", () => {
  it("uses good four-bar state when there are no browser hints (fallback)", () => {
    const snapshot = evaluateNetworkQuality(evidence());
    expect(snapshot.quality).toBe("good");
    expect(snapshot.source).toBe("fallback");
    expect(snapshot.bars).toBe(4);
    expect(snapshot.message).toBe(LOADING_MESSAGES.good);
  });

  it("reports four green bars for a good connection", () => {
    const snapshot = evaluateNetworkQuality(
      evidence({ hints: { effectiveType: "4g", downlink: 10, rtt: 50, saveData: false } }),
    );
    expect(snapshot.quality).toBe("good");
    expect(snapshot.bars).toBe(4);
    expect(snapshot.message).toBe("Your page is on the way.");
    expect(snapshot.source).toBe("browser");
  });

  it("reports amber bars and waiting copy for 3g", () => {
    const snapshot = evaluateNetworkQuality(
      evidence({ hints: { effectiveType: "3g", downlink: 1.6, rtt: 300, saveData: false } }),
    );
    expect(snapshot.quality).toBe("moderate");
    expect(snapshot.bars).toBe(3);
    expect(snapshot.message).toBe("Still loading... Please wait.");
  });

  it("uses two amber bars when saveData or 3g is slow", () => {
    expect(
      classifyConnectionHints({ effectiveType: "3g", downlink: 0.8, rtt: 300, saveData: false })
        .quality,
    ).toBe("moderate");
    const snapshot = evaluateNetworkQuality(
      evidence({ hints: { effectiveType: "3g", downlink: 0.8, rtt: 300, saveData: false } }),
    );
    expect(snapshot.bars).toBe(2);
    const saveData = evaluateNetworkQuality(
      evidence({ hints: { effectiveType: "3g", downlink: 2, rtt: 300, saveData: true } }),
    );
    expect(saveData.bars).toBe(2);
  });

  it("reports one warning bar for poor connections", () => {
    const snapshot = evaluateNetworkQuality(
      evidence({ hints: { effectiveType: "2g", downlink: 0.2, rtt: 1_200, saveData: false } }),
    );
    expect(snapshot.quality).toBe("poor");
    expect(snapshot.bars).toBe(1);
    expect(snapshot.message).toBe("Poor connection detected. Your page is taking longer to load.");
  });

  it("reports offline immediately with a retry action", () => {
    const snapshot = evaluateNetworkQuality(evidence({ online: false }));
    expect(snapshot.quality).toBe("offline");
    expect(snapshot.signal).toBe("offline");
    expect(snapshot.bars).toBe(0);
    expect(snapshot.message).toBe("No internet connection. Check your network and try again.");
    expect(snapshot.showRetry).toBe(true);
  });

  it("reports connection restored with four green bars", () => {
    const snapshot = evaluateNetworkQuality(
      evidence({
        hints: { effectiveType: "2g", downlink: 0.2, rtt: 1_200, saveData: false },
        restoredUntil: NOW + 1_000,
      }),
    );
    expect(snapshot.quality).toBe("good");
    expect(snapshot.signal).toBe("restored");
    expect(snapshot.bars).toBe(4);
    expect(snapshot.message).toBe("Connection restored. Finishing loading...");
    expect(snapshot.showRetry).toBe(false);
  });

  it("treats a slow server on a good connection as good, only changing the waiting copy", () => {
    const snapshot = evaluateNetworkQuality(
      evidence({
        hints: { effectiveType: "4g", downlink: 12, rtt: 40, saveData: false },
        telemetry: telemetry({
          slowResponseTimestamps: [NOW - 1_000, NOW - 500],
          lastDurationMs: SLOW_SERVER_WAIT_MS + 1_000,
        }),
        loadingDurationMs: SLOW_SERVER_WAIT_MS + 100,
      }),
    );
    expect(snapshot.quality).toBe("good");
    expect(snapshot.bars).toBe(4);
    expect(snapshot.slowServer).toBe(true);
    expect(snapshot.message).toBe(LOADING_MESSAGES.slowServer);
  });

  it("ignores a single temporary request failure", () => {
    const snapshot = evaluateNetworkQuality(
      evidence({
        hints: { effectiveType: "4g", downlink: 8, rtt: 60, saveData: false },
        telemetry: telemetry({
          failureStreak: 1,
          failureTimestamps: [NOW - 500],
        }),
      }),
    );
    expect(snapshot.quality).toBe("good");
    expect(snapshot.source).toBe("browser");
  });

  it("classifies repeated network failures as poor measured evidence", () => {
    const snapshot = evaluateNetworkQuality(
      evidence({
        hints: { effectiveType: "4g", downlink: 8, rtt: 60, saveData: false },
        telemetry: telemetry({
          failureStreak: 2,
          failureTimestamps: [NOW - 1_000, NOW - 200],
        }),
        loadingDurationMs: RETRY_AFTER_MS + 100,
      }),
    );
    expect(snapshot.quality).toBe("poor");
    expect(snapshot.source).toBe("measured");
    expect(snapshot.bars).toBe(1);
    expect(snapshot.showRetry).toBe(true);
  });

  it("ignores failures older than the telemetry window", () => {
    const snapshot = evaluateNetworkQuality(
      evidence({
        telemetry: telemetry({
          failureStreak: 2,
          failureTimestamps: [NOW - REQUEST_WINDOW_MS - 100, NOW - REQUEST_WINDOW_MS - 50],
        }),
      }),
    );
    expect(snapshot.quality).toBe("good");
  });

  it("does not classify repeated request timeouts as poor without network failures", () => {
    const snapshot = evaluateNetworkQuality(
      evidence({
        hints: { effectiveType: "4g", downlink: 12, rtt: 40, saveData: false },
        telemetry: telemetry({ timedOutTimestamps: [NOW - 2_000, NOW - 1_000] }),
        loadingDurationMs: RETRY_AFTER_MS + 200,
      }),
    );
    expect(snapshot.quality).toBe("good");
    expect(snapshot.bars).toBe(4);
    expect(snapshot.showRetry).toBe(true);
  });

  it("respects an externally stabilized quality hint", () => {
    const snapshot = buildNetworkSnapshot(
      evidence({ hints: { effectiveType: "4g", downlink: 10, rtt: 40, saveData: false } }),
      "moderate",
    );
    expect(snapshot.quality).toBe("moderate");
    expect(snapshot.bars).toBe(3);
  });

  it("reads browser hints without fabricating missing values", () => {
    expect(readConnectionHints(null)).toEqual({
      effectiveType: null,
      downlink: null,
      rtt: null,
      saveData: false,
    });
    expect(readConnectionHints({ effectiveType: "4g", downlink: Number.NaN, rtt: 80 })).toEqual({
      effectiveType: "4g",
      downlink: null,
      rtt: 80,
      saveData: false,
    });
  });
});
