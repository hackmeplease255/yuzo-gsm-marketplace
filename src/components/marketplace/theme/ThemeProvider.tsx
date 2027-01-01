import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import "./customer-theme.css";

export type ThemeMode = "light" | "dark";

type ThemeContextValue = {
  dark: boolean;
  theme: ThemeMode;
  setDark: (value: boolean) => void;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
};

const STORAGE_KEY = "tfx-theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "dark") return true;
    if (saved === "light") return false;
  } catch {
    // Storage can be unavailable in private or locked-down contexts.
  }
  if (typeof document !== "undefined" && document.documentElement.classList.contains("dark")) {
    return true;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * One theme owner for the whole storefront. It sets the `.dark` class on the
 * document root, persists the customer's choice and keeps every toggle in sync.
 * The inline script in the root shell applies the same choice before first paint.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  // First render matches the server so hydration stays clean. The boot script
  // has already applied the saved class before paint; this effect syncs state
  // to that choice right after hydration.
  const [dark, setDarkState] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setDarkState(readInitialTheme());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    try {
      window.localStorage.setItem(STORAGE_KEY, dark ? "dark" : "light");
    } catch {
      // The toggle still works for the current session if storage is blocked.
    }
  }, [dark, hydrated]);

  useEffect(() => {
    function onCustomToggle() {
      setDarkState((value) => !value);
    }
    function onStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) return;
      if (event.newValue === "dark") setDarkState(true);
      if (event.newValue === "light") setDarkState(false);
    }
    window.addEventListener("tfx:theme-toggle", onCustomToggle);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("tfx:theme-toggle", onCustomToggle);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setDark = useCallback((value: boolean) => setDarkState(value), []);
  const setTheme = useCallback((mode: ThemeMode) => setDarkState(mode === "dark"), []);
  const toggleTheme = useCallback(() => setDarkState((value) => !value), []);

  const value = useMemo<ThemeContextValue>(
    () => ({ dark, theme: dark ? "dark" : "light", setDark, setTheme, toggleTheme }),
    [dark, setDark, setTheme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
