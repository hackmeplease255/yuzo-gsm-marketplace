import { useCallback, useEffect, useState } from "react";
import { ADMIN_SECTION_IDS, type AdminSectionId } from "../layout/navigation";

function readHashSection(): AdminSectionId {
  if (typeof window === "undefined") return "overview";
  const hash = window.location.hash.replace(/^#/, "") as AdminSectionId;
  return ADMIN_SECTION_IDS.includes(hash) ? hash : "overview";
}

/** Hash-based section routing for /admin, kept in sync with browser history. */
export function useAdminSection() {
  const [section, setSection] = useState<AdminSectionId>(readHashSection);

  useEffect(() => {
    function onHashChange() {
      setSection(readHashSection());
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const selectSection = useCallback((next: AdminSectionId) => {
    setSection(next);
    try {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${next === "overview" ? "" : `#${next}`}`,
      );
    } catch {
      /* history unavailable */
    }
    document.getElementById("adm-main")?.scrollTo?.({ top: 0 });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return { section, selectSection };
}
