import type { LoadingOverlayProps } from "../loading.types";
import { BrandLoaderLogo } from "./BrandLoaderLogo";
import { SignalBars } from "./SignalBars";

/** Translucent glass loading layer; only the backdrop is translucent, content stays opaque. */
export function LoadingOverlay({ snapshot, leaving, onRetry, boot }: LoadingOverlayProps) {
  const warning = snapshot.quality === "offline" || snapshot.quality === "poor";

  return (
    <div
      className={`tf-loading${leaving ? " is-leaving" : ""}`}
      data-quality={snapshot.quality}
      data-signal={snapshot.signal}
      data-tf-boot={boot ? "true" : undefined}
      role="status"
      aria-live="polite"
      aria-atomic="false"
      aria-label="Loading TECHFIX UNLOCKER HUB"
    >
      <div className="tf-loading__backdrop" aria-hidden="true" />

      <div className="tf-loading__content">
        <BrandLoaderLogo />

        <h2 className="tf-loading__title">
          Loading
          <span className="tf-loading__dots" aria-hidden="true">
            ...
          </span>
        </h2>

        <div className="tf-loading__status">
          <SignalBars signal={snapshot.signal} bars={snapshot.bars} />

          <p
            key={snapshot.messageKey}
            className={`tf-loading__message${warning ? " is-warning" : ""}`}
          >
            {snapshot.message}
          </p>
        </div>

        {snapshot.showRetry && (
          <button type="button" className="tf-loading__retry" onClick={onRetry}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path
                d="M15.6 6.4A7 7 0 1 0 17 10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M15.8 3.2v3.6h-3.6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
