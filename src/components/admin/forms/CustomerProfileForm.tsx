import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Save, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { updateCustomerProfile } from "@/lib/admin/admin.functions";
import type { AdminUserRow } from "@/lib/admin/admin.functions";
import { AdminButton } from "../components/AdminButton";

export function CustomerProfileForm({
  user,
  canEdit,
  refresh,
}: {
  user: AdminUserRow;
  canEdit: boolean;
  refresh: () => Promise<void>;
}) {
  const save = useServerFn(updateCustomerProfile);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [phone, setPhone] = useState(user.phone);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDisplayName(user.displayName);
    setUsername(user.username);
    setPhone(user.phone);
    setError("");
  }, [user.userId, user.displayName, user.username, user.phone]);

  const dirty =
    displayName.trim() !== user.displayName ||
    username.trim() !== user.username ||
    phone.trim() !== user.phone;

  async function submit() {
    if (busy || !canEdit) return;
    setError("");
    if (!displayName.trim() && !username.trim()) {
      setError("Enter a display name or username.");
      return;
    }
    if (username.trim() && !/^[a-z0-9._-]{3,40}$/i.test(username.trim())) {
      setError(
        "Username must be 3-40 characters using letters, numbers, dots, dashes or underscores.",
      );
      return;
    }
    if (phone.trim() && !/^[0-9+() -]{5,30}$/.test(phone.trim())) {
      setError("Enter a valid phone number or leave it blank.");
      return;
    }
    setBusy(true);
    try {
      await save({
        data: {
          userId: user.userId,
          displayName: displayName.trim(),
          username: username.trim().toLowerCase(),
          phone: phone.trim(),
        },
      });
      toast.success("Customer profile updated and recorded in the audit log.");
      await refresh();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Unable to update this customer profile.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="adm-form"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {!canEdit && (
        <div className="adm-note adm-note-amber">
          <ShieldAlert aria-hidden="true" />
          <p>
            Profile editing needs the administrator database upgrade (
            <code>deploy/admin-upgrade.sql</code>). Existing profile details are read-only.
          </p>
        </div>
      )}
      <div className="adm-form-grid">
        <label className="adm-field">
          <span>Display name</span>
          <input
            value={displayName}
            maxLength={80}
            disabled={busy || !canEdit}
            placeholder="Customer display name"
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </label>
        <label className="adm-field">
          <span>Username</span>
          <input
            value={username}
            maxLength={40}
            disabled={busy || !canEdit}
            placeholder="username"
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
        <label className="adm-field">
          <span>Phone number</span>
          <input
            value={phone}
            maxLength={30}
            disabled={busy || !canEdit}
            placeholder="+255 700 000 000"
            onChange={(event) => setPhone(event.target.value)}
          />
        </label>
        <div className="adm-field">
          <span>Email address (managed by Supabase Auth)</span>
          <div className="adm-readonly-value">{user.email || "—"}</div>
          <em>Email changes require a verified customer request and are not editable here.</em>
        </div>
      </div>
      {error && (
        <p className="adm-error" role="alert">
          {error}
        </p>
      )}
      <div className="adm-form-actions">
        <AdminButton
          type="submit"
          variant="primary"
          size="sm"
          icon={<Save aria-hidden="true" />}
          loading={busy}
          disabled={!canEdit || !dirty}
        >
          Save profile changes
        </AdminButton>
      </div>
    </form>
  );
}
