import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ShieldAlert, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { suspendCustomer } from "@/lib/admin/admin.functions";
import type { AdminUserRow } from "@/lib/admin/admin.functions";
import { Modal, Pill, formatDateTime } from "../components/primitives";
import { AdminButton } from "../components/AdminButton";

const DURATIONS = [
  { value: "24h", label: "24 hours" },
  { value: "3d", label: "3 days" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "custom", label: "Custom date & time" },
  { value: "indefinite", label: "Indefinite (until restored)" },
] as const;

type Duration = (typeof DURATIONS)[number]["value"];

export function SuspendCustomerForm({
  user,
  canSuspend,
  onClose,
  refresh,
}: {
  user: AdminUserRow;
  canSuspend: boolean;
  onClose: () => void;
  refresh: () => Promise<void>;
}) {
  const suspend = useServerFn(suspendCustomer);
  const [duration, setDuration] = useState<Duration>("7d");
  const [customUntil, setCustomUntil] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const name = user.displayName || user.username || user.email || "this customer";

  function computeUntil(): string | null {
    if (user.banned) return null;
    if (duration === "indefinite") return null;
    if (duration === "custom") {
      if (!customUntil) throw new Error("Choose the date and time when the suspension should end.");
      const parsed = new Date(customUntil);
      if (Number.isNaN(parsed.getTime())) throw new Error("Enter a valid end date and time.");
      if (parsed.getTime() <= Date.now())
        throw new Error("The suspension end time must be in the future.");
      return parsed.toISOString();
    }
    const hours = duration === "24h" ? 24 : duration === "3d" ? 72 : duration === "7d" ? 168 : 720;
    return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
  }

  async function submit(suspendAccount: boolean) {
    if (busy || !canSuspend) return;
    setError("");
    try {
      if (suspendAccount) {
        if (reason.trim().length < 3)
          throw new Error("Enter a suspension reason (at least 3 characters).");
        if (user.isAdmin) throw new Error("Administrator accounts cannot be suspended.");
        if (!confirmed)
          throw new Error("Confirm that you understand this customer will be blocked.");
      } else if (!user.banned) {
        throw new Error("This account is not currently suspended.");
      }
      const until = suspendAccount ? computeUntil() : null;
      setBusy(true);
      await suspend({
        data: {
          userId: user.userId,
          suspend: suspendAccount,
          until: until,
          reason: reason.trim() || (suspendAccount ? "" : "Restored by administrator"),
        },
      });
      toast.success(
        suspendAccount
          ? `${name} suspended. Their active sessions can no longer access the storefront.`
          : `${name} restored. The customer can use the storefront again.`,
      );
      await refresh();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update this customer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={user.banned ? `Restore ${name}` : `Suspend ${name}`}
      subtitle={user.email || user.userId}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <>
          <AdminButton variant="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </AdminButton>
          {user.banned ? (
            <AdminButton
              variant="primary"
              icon={<UserCheck aria-hidden="true" />}
              loading={busy}
              disabled={!canSuspend}
              onClick={() => void submit(false)}
            >
              Restore account
            </AdminButton>
          ) : (
            <AdminButton
              variant="danger"
              icon={<UserX aria-hidden="true" />}
              loading={busy}
              disabled={!canSuspend || user.isAdmin || !confirmed}
              onClick={() => void submit(true)}
            >
              Suspend account
            </AdminButton>
          )}
        </>
      }
    >
      {!canSuspend && (
        <div className="adm-note adm-note-amber">
          <ShieldAlert aria-hidden="true" />
          <p>
            Account suspension needs the administrator database upgrade (
            <code>deploy/admin-upgrade.sql</code>). The action is disabled and no changes are made.
          </p>
        </div>
      )}

      {user.banned ? (
        <div className="adm-form">
          <div className="adm-note adm-note-green">
            <UserCheck aria-hidden="true" />
            <p>
              This account is currently restricted. Restoring clears the Supabase Auth ban and lets
              the customer sign in again. Wallet, orders and history are unchanged.
            </p>
          </div>
          <label className="adm-field">
            <span>Restoration note (optional)</span>
            <textarea
              rows={3}
              maxLength={500}
              value={reason}
              disabled={busy || !canSuspend}
              placeholder="For example: appeal reviewed and approved"
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
        </div>
      ) : (
        <div className="adm-form">
          <div className="adm-note adm-note-red">
            <ShieldAlert aria-hidden="true" />
            <p>
              Suspending blocks this customer from Supabase Auth with a <code>banned_until</code>{" "}
              timestamp. Their orders, wallet balance and history are preserved. Administrator
              accounts and your own account are protected.
            </p>
          </div>
          <div className="adm-pill-row">
            {user.isAdmin && <Pill tone="gold">Administrator — protected</Pill>}
            <Pill tone="neutral">{formatDateTime(user.lastSignInAt)} last sign-in</Pill>
          </div>
          <label className="adm-field">
            <span>Suspension duration</span>
            <select
              value={duration}
              disabled={busy || !canSuspend}
              onChange={(event) => setDuration(event.target.value as Duration)}
            >
              {DURATIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          {duration === "custom" && (
            <label className="adm-field">
              <span>End date &amp; time</span>
              <input
                type="datetime-local"
                value={customUntil}
                disabled={busy || !canSuspend}
                onChange={(event) => setCustomUntil(event.target.value)}
              />
            </label>
          )}
          <label className="adm-field">
            <span>Reason for suspension</span>
            <textarea
              rows={3}
              maxLength={500}
              value={reason}
              disabled={busy || !canSuspend}
              placeholder="Explain why this account is being suspended. This is stored in the audit log."
              onChange={(event) => setReason(event.target.value)}
            />
            <em>{reason.length}/500 characters</em>
          </label>
          <label className="adm-check">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={busy || !canSuspend || user.isAdmin}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            <span>
              <strong>I understand this customer will be blocked from signing in</strong>
              <em>The suspension can be reversed from this console at any time.</em>
            </span>
          </label>
          {error && (
            <p className="adm-error" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
      {user.banned && error && (
        <p className="adm-error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}
