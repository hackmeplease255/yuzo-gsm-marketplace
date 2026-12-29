import type { CSSProperties } from "react";

import type { LoadingSignal } from "../loading.types";

const BAR_COUNT = 4;

const SIGNAL_LABELS: Record<LoadingSignal, string> = {
  good: "Good connection",
  moderate: "Moderately slow connection",
  poor: "Poor connection",
  offline: "No internet connection",
  restored: "Connection restored",
};

export function SignalBars({ signal, bars }: { signal: LoadingSignal; bars: number }) {
  const lit = Math.max(0, Math.min(BAR_COUNT, bars));

  return (
    <div
      className="tf-loading-signal"
      data-signal={signal}
      data-bars={lit}
      role="img"
      aria-label={`Connection signal: ${SIGNAL_LABELS[signal]}`}
    >
      <div className="tf-loading-signal__bars" aria-hidden="true">
        {Array.from({ length: BAR_COUNT }, (_, index) => (
          <span
            key={index}
            className={index < lit ? "tf-loading-signal__bar is-lit" : "tf-loading-signal__bar"}
            style={{ "--tf-bar-index": index } as CSSProperties}
          />
        ))}
      </div>
      {signal === "offline" && <span className="tf-loading-signal__slash" aria-hidden="true" />}
    </div>
  );
}
