import { useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { checkFimipayDeposit } from "@/lib/fimipay.functions";

export type DepositCheckResult = {
  depositStatus: "pending" | "approved" | "rejected";
  providerStatus: string;
  message?: string | undefined;
};

export type DepositPollingOptions = {
  intervalMs?: number;
  enabled?: boolean;
  onResult: (id: string, result: DepositCheckResult) => void;
};

/**
 * Polls `checkFimipayDeposit` for pending deposit ids. The server function is
 * the only place that talks to Fimi Pay and the only path that can trigger the
 * row-locked wallet credit, so this hook merely refreshes the real status.
 */
export function useDepositPolling(
  ids: readonly string[],
  { intervalMs = 4000, enabled = true, onResult }: DepositPollingOptions,
) {
  const checkDeposit = useServerFn(checkFimipayDeposit);
  const callbackRef = useRef(onResult);
  callbackRef.current = onResult;
  const key = enabled ? ids.filter(Boolean).join(",") : "";

  useEffect(() => {
    if (!key) return;
    const list = key.split(",");
    let cancelled = false;
    let running = false;

    async function tick() {
      if (running || cancelled) return;
      running = true;
      try {
        for (const id of list) {
          if (cancelled) return;
          try {
            const result = (await checkDeposit({ data: { id } })) as DepositCheckResult;
            if (!cancelled) callbackRef.current(id, result);
          } catch {
            /* Transient network/provider errors keep the current state and retry next tick. */
          }
        }
      } finally {
        running = false;
      }
    }

    void tick();
    const timer = window.setInterval(() => void tick(), intervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [key, checkDeposit, intervalMs]);
}
