import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
const Context = createContext<{ user: User | null; ready: boolean; signOut: () => Promise<void> }>({
  user: null,
  ready: false,
  signOut: async () => {},
});
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();
  useEffect(() => {
    let live = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (live) {
        setUser(session?.user ?? null);
        setReady(true);
      }
      if (["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) {
        void router.invalidate();
        if (event !== "SIGNED_OUT") void qc.invalidateQueries();
      }
    });
    void supabase.auth.getUser().then(({ data }) => {
      if (live) {
        setUser(data.user);
        setReady(true);
      }
    });
    return () => {
      live = false;
      subscription.unsubscribe();
    };
  }, [router, qc]);
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    setUser(null);
    await router.navigate({ to: "/auth", replace: true });
  }
  return <Context.Provider value={{ user, ready, signOut }}>{children}</Context.Provider>;
}
export function useSession() {
  return useContext(Context);
}
