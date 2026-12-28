import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { defaultMarket, findMarket, MARKET_STORAGE_KEY, type Market } from "@/lib/markets";

type MarketContextValue = {
  market: Market;
  selectMarket: (code: string) => void;
};

const MarketContext = createContext<MarketContextValue>({
  market: defaultMarket,
  selectMarket: () => {},
});

/** Keeps the visitor's country across navigation (localStorage, no schema change). */
export function MarketProvider({ children }: { children: ReactNode }) {
  const [code, setCode] = useState(defaultMarket.code);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(MARKET_STORAGE_KEY);
      if (stored) setCode(findMarket(stored).code);
    } catch {
      /* storage unavailable — stay on the default market */
    }
  }, []);

  const selectMarket = useCallback((next: string) => {
    const market = findMarket(next);
    setCode(market.code);
    try {
      window.localStorage.setItem(MARKET_STORAGE_KEY, market.code);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({ market: findMarket(code), selectMarket }),
    [code, selectMarket],
  );

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
}

export function useMarket() {
  return useContext(MarketContext);
}
