export function Logo({ compact = false, mono = false }: { compact?: boolean; mono?: boolean }) {
  return (
    <span className={`techfix-logo ${mono ? "monochrome" : ""}`} aria-label="TECHFIXUNLOCKER HUB">
      <svg className="techfix-mark" viewBox="0 0 48 48" aria-hidden="true">
        <path
          d="M14 20v-7a10 10 0 0 1 19-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M6 20h33l-5 23H11z" fill="currentColor" />
        <path d="m27 23-9 11h7l-4 8 14-14h-8z" className="logo-flash" />
        <path d="M40 16h7M39 10l5-4M41 23l5 4" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      {!compact && (
        <span className="wordmark">
          <span className="wordmark-top">
            <span className="wordmark-tech">TECHFIX</span>
            <span className="wordmark-unlock">UNLOCKER</span>
          </span>
          <span className="wordmark-bottom">HUB</span>
        </span>
      )}
    </span>
  );
}
