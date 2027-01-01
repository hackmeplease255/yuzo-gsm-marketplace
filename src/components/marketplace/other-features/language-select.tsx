import { useEffect, useRef, useState } from "react";
import { ChevronDown, Globe } from "lucide-react";

const LANGUAGES = [
  { code: "en", label: "English", short: "EN", flag: "🇬🇧" },
  { code: "fr", label: "Français", short: "FR", flag: "🇫🇷" },
  { code: "es", label: "Español", short: "ES", flag: "🇪🇸" },
  { code: "pt", label: "Português", short: "PT", flag: "🇵🇹" },
  { code: "sw", label: "Kiswahili", short: "SW", flag: "🇹🇿" },
] as const;

/** Language chooser with a reference-style dropdown. It saves the choice locally. */
export function LanguageSelect({
  className = "nav-language",
  showFlag = false,
}: {
  className?: string;
  showFlag?: boolean;
}) {
  const [code, setCode] = useState("en");
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("tfx-language");
    if (saved && LANGUAGES.some((item) => item.code === saved)) {
      setCode(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  function change(next: string) {
    setCode(next);
    window.localStorage.setItem("tfx-language", next);
    document.documentElement.lang = next;
    setOpen(false);
  }

  const active = LANGUAGES.find((item) => item.code === code) ?? LANGUAGES[0];

  return (
    <div className={`language-select ${className}`} ref={wrap}>
      <button
        type="button"
        className="language-trigger"
        aria-label={`Language: ${active.label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {showFlag ? (
          <span className="tfx-language-flag" aria-hidden="true">
            {active.flag}
          </span>
        ) : (
          <Globe aria-hidden="true" />
        )}
        <strong>{active.short}</strong>
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div className="language-menu" role="listbox" aria-label="Choose language">
          {LANGUAGES.map((item) => (
            <button
              key={item.code}
              type="button"
              role="option"
              aria-selected={item.code === code}
              className={item.code === code ? "active" : ""}
              onClick={() => change(item.code)}
            >
              <span aria-hidden="true">{item.flag}</span>
              <span>{item.label}</span>
              <small>{item.short}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
