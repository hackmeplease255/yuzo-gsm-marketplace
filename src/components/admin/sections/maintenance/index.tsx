import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Clock3, Eye, Power, Save, ShieldCheck, Wrench } from "lucide-react";
import { toast } from "sonner";
import { MAINTENANCE_HEADING, MAINTENANCE_HOME_LABEL, MAINTENANCE_TEXT } from "@/lib/maintenance";
import { setMaintenanceMode } from "@/lib/admin/admin.functions";
import type { AdminSectionProps } from "../../types";
import {
  ConfirmDialog,
  SectionHeading,
  formatDateTime,
  useBodyLock,
  useEscape,
  type ConfirmRequest,
} from "../../components/primitives";

const MESSAGE_LIMIT = 500;

export function MaintenanceSection({ data, refresh }: AdminSectionProps) {
  const current = data.maintenance;
  const [enabled, setEnabled] = useState(current.enabled);
  const [message, setMessage] = useState(current.message);
  const [preview, setPreview] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const save = useServerFn(setMaintenanceMode);
  const previewTarget =
    typeof document === "undefined"
      ? null
      : (document.querySelector<HTMLElement>(".adm-root") ?? document.body);

  useEffect(() => {
    setEnabled(current.enabled);
    setMessage(current.message);
  }, [current.enabled, current.message, current.updated_at]);

  useEscape(() => setPreview(false), preview);
  useBodyLock(preview);

  const cleanMessage = message.trim();
  const dirty = enabled !== current.enabled || cleanMessage !== current.message.trim();

  function requestSave() {
    if (!dirty) {
      toast.info("There are no unsaved maintenance changes.");
      return;
    }
    const turningOn = enabled && !current.enabled;
    const turningOff = !enabled && current.enabled;
    setConfirm({
      title: turningOn
        ? "Turn ON system maintenance mode?"
        : turningOff
          ? "Turn OFF system maintenance mode?"
          : "Save maintenance notice changes?",
      message: turningOn
        ? "Every customer-facing page and operation will immediately show the maintenance notice. Only administrators can sign in at /admin/login and use this console. Payment webhooks and already-initiated verified deposits continue to be processed safely."
        : turningOff
          ? "The storefront, customer login, registration, wallet, dashboard and ordering will become available to customers immediately."
          : "The public maintenance notice is updated. Customers will see the new message whenever maintenance mode is ON.",
      details: [
        `Status: ${current.enabled ? "ON" : "OFF"} → ${enabled ? "ON" : "OFF"}`,
        cleanMessage
          ? `Public message: ${cleanMessage}`
          : "Public message: none (default notice only)",
        "Administrators keep access to /admin during maintenance.",
        "The change is enforced server-side and recorded in the audit log.",
      ],
      confirmLabel: turningOn
        ? "Enable maintenance mode"
        : turningOff
          ? "Disable maintenance mode"
          : "Save notice",
      tone: turningOn ? "warning" : turningOff ? "primary" : "primary",
      onConfirm: async () => {
        try {
          await save({ data: { enabled, message: cleanMessage } });
          toast.success(
            turningOn
              ? "Maintenance mode is ON. Customers now see the maintenance screen."
              : turningOff
                ? "Maintenance mode is OFF. The storefront is available again."
                : "Maintenance notice saved.",
          );
          await refresh();
        } catch (caught) {
          const text =
            caught instanceof Error ? caught.message : "Unable to save maintenance settings.";
          toast.error(text);
          throw caught;
        }
      },
    });
  }

  return (
    <div className="adm-section">
      <SectionHeading
        title="System maintenance mode"
        description="Temporarily block all customer-facing pages and operations while keeping the administrator console available."
        actions={
          <span
            className={`adm-maint-chip adm-maint-chip-lg ${current.enabled ? "is-on" : "is-off"}`}
          >
            <i aria-hidden="true" />
            Maintenance is {current.enabled ? "ON" : "OFF"}
          </span>
        }
      />

      <div className="adm-maint-grid">
        <section className="adm-card adm-maint-card">
          <div className="adm-card-head">
            <div>
              <h3>SYSTEM MAINTENANCE MODE</h3>
              <p>Global switch for every customer-facing area of TECHFIX UNLOCKER HUB.</p>
            </div>
            <span className={`adm-card-icon ${enabled ? "adm-tone-amber" : "adm-tone-green"}`}>
              <Power aria-hidden="true" />
            </span>
          </div>

          <div className={`adm-maint-toggle-row ${enabled ? "is-on" : "is-off"}`}>
            <div>
              <strong>{enabled ? "Maintenance will be ON" : "Maintenance will be OFF"}</strong>
              <span>
                {enabled
                  ? "Visitors, customers and new operations will be blocked with the maintenance notice."
                  : "Customers can browse the storefront, sign in, top up and place orders normally."}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="System maintenance mode"
              className={`adm-switch ${enabled ? "is-on" : ""}`}
              onClick={() => setEnabled((value) => !value)}
            >
              <span className="adm-switch-track">
                <span className="adm-switch-thumb" />
              </span>
              <strong>{enabled ? "ON" : "OFF"}</strong>
            </button>
          </div>

          <label className="adm-field">
            <span>
              Announcement message for customers <em className="adm-optional">(optional)</em>
            </span>
            <textarea
              rows={4}
              maxLength={MESSAGE_LIMIT}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="For example: We are upgrading our servers today. Services will be back by 16:00 EAT."
            />
            <em>
              {message.length}/{MESSAGE_LIMIT} characters · Shown under the standard maintenance
              message. Leave blank to show only the default notice.
            </em>
          </label>

          <div className="adm-maint-actions">
            <button
              type="button"
              className="adm-btn adm-btn-ghost"
              onClick={() => setPreview(true)}
            >
              <Eye aria-hidden="true" /> Preview customer screen
            </button>
            <button
              type="button"
              className={`adm-btn ${enabled && !current.enabled ? "adm-btn-warning" : "adm-btn-primary"}`}
              onClick={requestSave}
            >
              <Save aria-hidden="true" />
              {enabled && !current.enabled
                ? "Save & enable maintenance"
                : !enabled && current.enabled
                  ? "Save & disable maintenance"
                  : "Save maintenance settings"}
            </button>
          </div>

          {dirty && (
            <p className="adm-note adm-note-amber adm-mt">
              <AlertTriangle aria-hidden="true" />
              <span>You have unsaved changes. Use the save button above to apply them.</span>
            </p>
          )}
        </section>

        <div className="adm-maint-side">
          <section className="adm-card">
            <div className="adm-card-head">
              <div>
                <h3>Live status</h3>
                <p>The switch currently stored in the database.</p>
              </div>
              <span className="adm-card-icon">
                <Clock3 aria-hidden="true" />
              </span>
            </div>
            <ul className="adm-snapshot">
              <li>
                <span
                  className={`adm-snapshot-icon ${current.enabled ? "adm-tone-red" : "adm-tone-green"}`}
                >
                  <Power aria-hidden="true" />
                </span>
                <div>
                  <strong>Maintenance mode is {current.enabled ? "ON" : "OFF"}</strong>
                  <span>
                    {current.enabled
                      ? "Customer pages are currently blocked"
                      : "Storefront is currently live for customers"}
                  </span>
                </div>
              </li>
              <li>
                <span className="adm-snapshot-icon adm-tone-blue">
                  <Clock3 aria-hidden="true" />
                </span>
                <div>
                  <strong>Last changed {formatDateTime(current.updated_at)}</strong>
                  <span>Every change is recorded in the audit log</span>
                </div>
              </li>
              <li>
                <span className="adm-snapshot-icon adm-tone-gold">
                  <Wrench aria-hidden="true" />
                </span>
                <div>
                  <strong>
                    {cleanMessage ? "Custom message will be shown" : "No custom message set"}
                  </strong>
                  <span>
                    {cleanMessage
                      ? `“${cleanMessage.slice(0, 80)}${cleanMessage.length > 80 ? "…" : ""}”`
                      : "Only the standard notice appears"}
                  </span>
                </div>
              </li>
            </ul>
          </section>

          <section className="adm-card adm-maint-info">
            <div className="adm-card-head">
              <div>
                <h3>What happens when ON</h3>
                <p>Enforced on the server and in PostgreSQL, not just hidden in the UI.</p>
              </div>
              <span className="adm-card-icon">
                <ShieldCheck aria-hidden="true" />
              </span>
            </div>
            <ul className="adm-check-list">
              <li>
                <ShieldCheck aria-hidden="true" />
                <span>
                  Homepage, services, service details, Tool Rental and Activation pages show the
                  maintenance screen — even from direct URLs.
                </span>
              </li>
              <li>
                <ShieldCheck aria-hidden="true" />
                <span>
                  Customer login, registration, dashboard, wallet top-ups, deposits, support and new
                  orders are blocked.
                </span>
              </li>
              <li>
                <ShieldCheck aria-hidden="true" />
                <span>
                  <strong>Administrator bypass:</strong> admins can still sign in at{" "}
                  <code>/admin/login</code> and manage prices and maintenance from this console.
                </span>
              </li>
              <li>
                <ShieldCheck aria-hidden="true" />
                <span>
                  <strong>Payments stay safe:</strong> payment webhooks and already-initiated
                  verified deposit processing are not interrupted.
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>

      {preview &&
        previewTarget &&
        createPortal(
        <div
          className="adm-overlay adm-overlay-top"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPreview(false);
          }}
        >
          <div
            className="adm-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Maintenance screen preview"
          >
            <div className="adm-preview-head">
              <div>
                <strong>Customer preview</strong>
                <span>
                  {enabled
                    ? "This will be shown when you save."
                    : "Preview of the ON state — maintenance is currently OFF."}
                </span>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-ghost adm-btn-sm"
                onClick={() => setPreview(false)}
              >
                Close preview
              </button>
            </div>
            <div className="adm-preview-frame">
              <div className="adm-preview-art" aria-hidden="true">
                <span className="adm-preview-icon">
                  <Wrench />
                </span>
              </div>
              <span className="adm-preview-badge">Maintenance in progress</span>
              <h3>{MAINTENANCE_HEADING}</h3>
              <p>{MAINTENANCE_TEXT}</p>
              {cleanMessage && (
                <div className="adm-preview-message">
                  <span>Message from our team</span>
                  <p>{cleanMessage}</p>
                </div>
              )}
              <span className="adm-preview-btn">{MAINTENANCE_HOME_LABEL}</span>
            </div>
          </div>
        </div>,
          previewTarget,
        )}

      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
