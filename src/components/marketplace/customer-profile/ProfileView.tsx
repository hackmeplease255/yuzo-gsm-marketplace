import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AtSign,
  BadgeCheck,
  CalendarDays,
  Hash,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { accountQuery } from "@/lib/queries";
import { useSession } from "@/components/marketplace/login/session";
import { TwoFactor } from "@/components/marketplace/login/two-factor";

function memberSince(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Stable customer number derived from the real profile id (display only). */
function customerNumber(id: string | null | undefined) {
  if (!id) return "—";
  return `TFX-${id.replace(/-/g, "").slice(-6).toUpperCase()}`;
}

/** Initial shown when the customer has no avatar image, like UnlockRapide. */
function initialFor(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

/**
 * Authenticated customer profile: identity summary, editable account
 * information (existing profiles columns only), password change and 2FA.
 */
export function ProfileView() {
  const { data: a } = useSuspenseQuery(accountQuery);
  const { user } = useSession();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);

  const displayName = a.profile?.display_name || a.profile?.username || "Customer";
  const email = user?.email ?? "";
  const avatarInitial = initialFor(displayName);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const f = new FormData(event.currentTarget);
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

  async function password(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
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
    <>
      <section className="profile-hero" aria-labelledby="profile-title">
        <div className="profile-hero-top">
          <div>
            <h1 id="profile-title">My profile</h1>
            <p>Your details, preferences and account security.</p>
          </div>
          <Button asChild variant="secondary" size="sm" className="profile-2fa-btn">
            <a href="#two-factor">
              <ShieldCheck aria-hidden="true" />
              Set up 2FA
            </a>
          </Button>
        </div>

        <div className="profile-identity">
          <div className="profile-hero-avatar" aria-hidden="true">
            {a.profile?.avatar_url ? (
              <img src={a.profile.avatar_url} alt="" />
            ) : (
              <span className="profile-hero-initial">{avatarInitial}</span>
            )}
          </div>
          <div className="profile-identity-copy">
            <h2>{displayName}</h2>
            <div className="profile-identity-badges">
              <span className="profile-badge profile-badge--verified">
                <BadgeCheck aria-hidden="true" />
                Verified account
              </span>
              {a.profile?.username && (
                <span className="profile-badge">
                  <AtSign aria-hidden="true" />
                  {a.profile.username}
                </span>
              )}
            </div>
          </div>
        </div>

        <dl className="profile-facts">
          <div>
            <dt>
              <CalendarDays aria-hidden="true" />
              Member since
            </dt>
            <dd>{memberSince(a.profile?.created_at)}</dd>
          </div>
          <div>
            <dt>
              <Mail aria-hidden="true" />
              Email
            </dt>
            <dd>{email || "—"}</dd>
          </div>
          <div>
            <dt>
              <Phone aria-hidden="true" />
              WhatsApp / phone
            </dt>
            <dd>{a.profile?.phone || "Not set"}</dd>
          </div>
          <div>
            <dt>
              <Hash aria-hidden="true" />
              Customer no.
            </dt>
            <dd>{customerNumber(a.profile?.id)}</dd>
          </div>
        </dl>
      </section>

      <div className="profile-grid">
        <section className="panel profile-panel" aria-labelledby="account-info-title">
          <div className="panel-title">
            <h3 id="account-info-title">Account information</h3>
            <UserRound size={18} className="text-primary" aria-hidden="true" />
          </div>
          <form onSubmit={save}>
            <div className="field">
              <label htmlFor="display-name">Full name</label>
              <input
                name="display_name"
                id="display-name"
                required
                defaultValue={a.profile?.display_name ?? ""}
              />
            </div>
            <div className="form-grid">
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
                <label htmlFor="phone">WhatsApp / phone number</label>
                <input name="phone" id="phone" defaultValue={a.profile?.phone ?? ""} />
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="email-profile">Email address</label>
                <input id="email-profile" value={email} readOnly />
                <p className="field-hint">Contact support to change the email on your account.</p>
              </div>
              <div className="field">
                <label htmlFor="country-profile">Country / market</label>
                <input id="country-profile" value="Tanzania (TZS)" readOnly />
                <p className="field-hint">
                  Tanzania is the default market. Wallet top-ups and orders settle in TZS.
                </p>
              </div>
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
            <div className="form-grid">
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
              <Save aria-hidden="true" />
              {busy ? "Saving…" : "Save changes"}
            </Button>
          </form>
        </section>

        <section className="panel profile-panel" aria-labelledby="password-title">
          <div className="panel-title">
            <h3 id="password-title">Change password</h3>
            <KeyRound size={18} className="text-primary" aria-hidden="true" />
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
            <Button type="submit" variant="outline" disabled={passwordBusy}>
              <Lock aria-hidden="true" />
              {passwordBusy ? "Updating…" : "Update password"}
            </Button>
          </form>
        </section>
      </div>

      <div id="two-factor" className="profile-two-factor">
        <TwoFactor />
      </div>
    </>
  );
}
