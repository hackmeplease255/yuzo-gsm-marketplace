import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Service } from "@/lib/marketplace";
import type { QuickOrderContextValue } from "./types";
import { QuickOrderModal } from "./QuickOrderModal";

const QuickOrderContext = createContext<QuickOrderContextValue | null>(null);

/** Owns the selected service for the single Quick Order modal in the app shell. */
export function QuickOrderProvider({ children }: { children: ReactNode }) {
  const [service, setService] = useState<Service | null>(null);
  const openQuickOrder = useCallback((next: Service) => setService(next), []);
  const closeQuickOrder = useCallback(() => setService(null), []);
  const value = useMemo<QuickOrderContextValue>(
    () => ({ service, openQuickOrder, closeQuickOrder }),
    [service, openQuickOrder, closeQuickOrder],
  );

  return (
    <QuickOrderContext.Provider value={value}>
      {children}
      <QuickOrderModal service={service} onClose={closeQuickOrder} />
    </QuickOrderContext.Provider>
  );
}

export function useQuickOrder() {
  const context = useContext(QuickOrderContext);
  if (!context) throw new Error("useQuickOrder must be used inside QuickOrderProvider");
  return context;
}
