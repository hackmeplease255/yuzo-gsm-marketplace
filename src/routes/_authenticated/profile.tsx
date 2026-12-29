import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { UserRound, Save, KeyRound } from "lucide-react";
import { TwoFactor } from "@/components/marketplace/login/two-factor";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { accountQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { useSession } from "@/components/marketplace/login/session";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
export const Route = createFileRoute("/_authenticated/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  head: () =>
    head(
      "My profile",
      "Manage your TECHFIX UNLOCKER HUB profile, preferences and account security.",
    ),
  component: Profile,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function Profile() {
  const { data: a } = useSuspenseQuery(accountQuery);
  const { user } = useSession();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const r = await supabase
      .from("profiles")
      .update({
        display_name: String(f.get("display_name")),
        username: String(f.get("username")),
        phone: String(f.get("phone")),
        avatar_url: String(f.get("avatar_url")),
        language: String(f.get("language")),
        currency: String(f.get("currency")),
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);
    if (r.error) toast.error(r.error.message);
    else {
      toast.success("Profile saved");
      await qc.invalidateQueries({ queryKey: ["account"] });
    }
    setBusy(false);
  }
  async function password(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get("new_password") !== f.get("confirm_password")) {
      toast.error("Passwords do not match");
      return;
    }
    setPasswordBusy(true);
    const r = await supabase.auth.updateUser({
      password: String(f.get("new_password")),
      current_password: String(f.get("current_password")),
    });
    if (r.error) toast.error(r.error.message);
    else {
      toast.success("Password updated");
      form.reset();
    }
    setPasswordBusy(false);
  }
  return (
    <AccountLayout admin={a.isAdmin}>
      <div className="account-title">
        <div>
          <h1>My profile</h1>
          <p>Your details, preferences and account security.</p>
        </div>
        <UserRound className="text-primary" />
      </div>
      <div className="panel">
        <div className="profile-avatar">
          {a.profile?.avatar_url ? (
            <img src={a.profile.avatar_url} alt="Profile avatar" />
          ) : (
            <UserRound />
          )}
        </div>
        <form onSubmit={save}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="display-name">Display name</label>
              <input
                name="display_name"
                id="display-name"
                required
                defaultValue={a.profile?.display_name ?? ""}
              />
            </div>
            <div className="field">
              <label htmlFor="username-profile">Username</label>
              <input
                name="username"
                id="username-profile"
                required
                defaultValue={a.profile?.username ?? ""}
              />
            </div>
            <div className="field">
              <label htmlFor="email-profile">Email address</label>
              <input id="email-profile" value={user?.email ?? ""} readOnly />
            </div>
            <div className="field">
              <label htmlFor="phone">Phone number</label>
              <input name="phone" id="phone" defaultValue={a.profile?.phone ?? ""} />
            </div>
            <div className="field">
              <label htmlFor="avatar-url">Profile image URL</label>
              <input
                name="avatar_url"
                id="avatar-url"
                type="url"
                placeholder="https://…"
                defaultValue={a.profile?.avatar_url ?? ""}
              />
            </div>
            <div className="field">
              <label htmlFor="language-profile">Language preference</label>
              <select
                name="language"
                id="language-profile"
                defaultValue={a.profile?.language ?? "en"}
              >
                <option value="en">English</option>
                <option value="sw">Kiswahili</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="currency-profile">Currency preference</label>
              <select
                name="currency"
                id="currency-profile"
                defaultValue={a.profile?.currency ?? "TZS"}
              >
                <option value="TZS">TZS — Tanzanian shilling</option>
                <option value="USD">USD — US dollar (display preference)</option>
              </select>
            </div>
          </div>
          <p className="notice">
            Wallet transactions are settled in TZS. Language and currency preferences are saved to
            your account.
          </p>
          <Button type="submit" disabled={busy}>
            <Save />
            {busy ? "Saving…" : "Save changes"}
          </Button>
        </form>
      </div>
      <TwoFactor />
      <div className="panel mt-6">
        <div className="panel-title">
          <h3>Password management</h3>
          <KeyRound size={18} className="text-primary" />
        </div>
        <form onSubmit={password}>
          <div className="field">
            <label htmlFor="current-password">Current password</label>
            <input
              type="password"
              id="current-password"
              name="current_password"
              autoComplete="current-password"
              required
            />
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="new-password">New password</label>
              <input
                type="password"
                id="new-password"
                name="new_password"
                minLength={8}
                autoComplete="new-password"
                required
              />
              <p className="field-hint">
                At least 8 characters, with at least one letter and one number. Uppercase letters
                and symbols are optional.
              </p>
            </div>
            <div className="field">
              <label htmlFor="confirm-password">Confirm new password</label>
              <input
                type="password"
                id="confirm-password"
                name="confirm_password"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </div>
          </div>
          <Button type="submit" variant="outline" disabled={passwordBusy}>
            {passwordBusy ? "Updating…" : "Update password"}
          </Button>
        </form>
      </div>
    </AccountLayout>
  );
}
