import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const RECOVERY_MARKER = "tfx-password-recovery";

function readRecoveryMarker() {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(RECOVERY_MARKER) === "1";
  } catch {
    return false;
  }
}

function writeRecoveryMarker(active: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (active) window.sessionStorage.setItem(RECOVERY_MARKER, "1");
    else window.sessionStorage.removeItem(RECOVERY_MARKER);
  } catch {
    /* storage unavailable */
  }
}

const Context = createContext<{
  user: User | null;
  ready: boolean;
  recovery: boolean;
  clearRecovery: () => void;
  signOut: () => Promise<void>;
}>({
  user: null,
  ready: false,
  recovery: false,
  clearRecovery: () => {},
  signOut: async () => {},
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [recovery, setRecovery] = useState(readRecoveryMarker);
  const router = useRouter();
  const qc = useQueryClient();

  const clearRecovery = useCallback(() => {
    writeRecoveryMarker(false);
    setRecovery(false);
  }, []);

  useEffect(() => {
    let live = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (live) {
        setUser(session?.user ?? null);
        setReady(true);
      }
      if (event === "PASSWORD_RECOVERY") {
        writeRecoveryMarker(true);
        if (live) setRecovery(true);
      }
      if (event === "SIGNED_OUT") {
        writeRecoveryMarker(false);
        if (live) setRecovery(false);
      }
      if (["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) {
        void router.invalidate();
        if (event !== "SIGNED_OUT") void qc.invalidateQueries();
      }
    });
    void supabase.auth.getUser().then(({ data }) => {
      if (live) {
        setUser(data.user ?? null);
        setReady(true);
      }
    });
    return () => {
      live = false;
      subscription.unsubscribe();
    };
  }, [router, qc]);

  async function signOut() {
    writeRecoveryMarker(false);
    setRecovery(false);
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    setUser(null);
    await router.navigate({ to: "/auth", replace: true });
  }

  return (
    <Context.Provider value={{ user, ready, recovery, clearRecovery, signOut }}>
      {children}
    </Context.Provider>
  );
}

export function useSession() {
  return useContext(Context);
}
