import { Home, Wrench } from "lucide-react";
import {
  MAINTENANCE_HEADING,
  MAINTENANCE_HOME_LABEL,
  MAINTENANCE_TEXT,
  type MaintenanceState,
} from "@/lib/maintenance";

/**
 * Client/SPA maintenance screen. Mirrors the server-rendered page so both the
 * server gate and in-app navigations show the exact same professional notice.
 */
export function MaintenanceScreen({ state }: { state: MaintenanceState }) {
  const message = state.message.trim();
  return (
    <div className="maint-screen">
      <div className="maint-glow" aria-hidden="true" />
      <main className="maint-shell">
        <p className="maint-brand">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path
              d="M14 20v-7a10 10 0 0 1 19-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path d="M6 20h33l-5 23H11z" fill="currentColor" />
            <path d="m27 23-9 11h7l-4 8 14-14h-8z" fill="#0b1730" />
          </svg>
          TECHFIX UNLOCKER <b>HUB</b>
        </p>
        <section className="maint-card" aria-labelledby="maintenance-title">
          <span className="maint-badge">
            <i aria-hidden="true" />
            Maintenance in progress
          </span>
          <div className="maint-art" aria-hidden="true">
            <span className="maint-ring" />
            <span className="maint-ring maint-ring-two" />
            <span className="maint-halo" />
            <span className="maint-core">
              <Wrench />
            </span>
            <span className="maint-dot maint-dot-one" />
            <span className="maint-dot maint-dot-two" />
          </div>
          <h1 id="maintenance-title">{MAINTENANCE_HEADING}</h1>
          <p className="maint-lead">{MAINTENANCE_TEXT}</p>
          {message && (
            <div className="maint-message" role="note">
              <span className="maint-message-label">Message from our team</span>
              <p>{message}</p>
            </div>
          )}
          <div className="maint-actions">
            <a className="maint-home" href="/">
              <Home aria-hidden="true" />
              {MAINTENANCE_HOME_LABEL}
            </a>
          </div>
          <div className="maint-foot">
            <span>TECHFIX UNLOCKER HUB</span>
            <a href="/admin/login">Administrator sign in</a>
          </div>
        </section>
      </main>
    </div>
  );
}
