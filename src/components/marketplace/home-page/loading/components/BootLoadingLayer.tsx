import { useEffect, useState } from "react";

import { BOOT_FALLBACK_MS, LOADING_HANDOFF_EVENT, LOADING_MESSAGES } from "../loading.constants";
import type { NetworkSnapshot } from "../loading.types";
import { LoadingOverlay } from "./LoadingOverlay";

/**
 * Server-rendered first paint of the loading layer. It lives at the top of the
 * page body, before the header and homepage, so the branded glass screen paints
 * first even while the rest of the HTML is still arriving. Once React hydrates,
 * PageLoadingProvider renders the live overlay and this layer is removed.
 */
const BOOT_SNAPSHOT: NetworkSnapshot = {
  quality: "good",
  signal: "good",
  bars: 4,
  message: LOADING_MESSAGES.good,
  messageKey: "good",
  showRetry: false,
  online: true,
  restored: false,
  slowServer: false,
  source: "fallback",
  loadingDurationMs: 0,
};

export function BootLoadingLayer() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const hide = () => setVisible(false);
    window.addEventListener(LOADING_HANDOFF_EVENT, hide);
    const failsafe = window.setTimeout(hide, BOOT_FALLBACK_MS);
    return () => {
      window.removeEventListener(LOADING_HANDOFF_EVENT, hide);
      window.clearTimeout(failsafe);
    };
  }, []);

  if (!visible) return null;

  return (
    <LoadingOverlay
      snapshot={BOOT_SNAPSHOT}
      leaving={false}
      onRetry={() => window.location.reload()}
      boot
    />
  );
}
