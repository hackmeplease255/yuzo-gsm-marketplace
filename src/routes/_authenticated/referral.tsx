import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Gift, Copy, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { accountQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
export const Route = createFileRoute("/_authenticated/referral")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  head: () =>
    head(
      "Invite your friends",
      "Share your personal TECHFIX UNLOCKER HUB referral link and track invitations.",
    ),
  component: Referral,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function Referral() {
  const { data: a } = useSuspenseQuery(accountQuery);
  const [link, setLink] = useState("");
  useEffect(() => {
    const url = new URL("/register", window.location.origin);
    url.searchParams.set("ref", a.profile?.referral_code ?? "");
    setLink(url.toString());
  }, [a.profile?.referral_code]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Referral link copied");
    } catch {
      toast.error("Copy unavailable. Select and copy the link manually.");
    }
  }
  return (
    <AccountLayout admin={a.isAdmin}>
      <div className="account-title">
        <div>
          <h1>Referral</h1>
          <p>Great tools are better when shared.</p>
        </div>
      </div>
      <div className="referral-box">
        <div className="referral-head">
          <span className="referral-icon">
            <Gift size={20} />
          </span>
          <div>
            <h2>Your referrals</h2>
            <p>Track everyone who joins with your link.</p>
          </div>
          <span className="referral-count">
            {a.referralInvited} invited
            <small>See all</small>
          </span>
        </div>
        <span className="referral-program">
          <i /> Program active
        </span>
        <p className="referral-copy">
          {a.referralInvited > 0
            ? `${a.referralInvited} ${a.referralInvited === 1 ? "person has" : "people have"} joined with your link so far. Keep sharing to grow your referrals.`
            : "No sign-ups yet. Share your link with friends who use GSM tools. Sign-ups through your link are tracked here, and our team confirms reward eligibility."}
        </p>
        <div className="referral-actions">
          <Button variant="outline" onClick={() => void copy()}>
            <Copy />
            Copy link
          </Button>
          <Button asChild className="whatsapp-button">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Join me on TECHFIX UNLOCKER HUB: ${link}`)}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle />
              WhatsApp
            </a>
          </Button>
        </div>
        <div className="copy-link mt-4">
          <span>Your referral link</span>
          <input
            aria-label="Your referral link"
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
          />
        </div>
        <p className="referral-code">
          Your referral code: <strong>{a.profile?.referral_code}</strong>
        </p>
      </div>
      <div className="panel mb-6">
        <div className="panel-title">
          <h3>Monthly goal</h3>
          <Gift className="text-primary" size={18} />
        </div>
        <p className="text-xs text-muted-foreground">
          {Math.max(0, 10 - a.referralInvited)} more validated referrals this month to be eligible
          for a prize. Prize terms are confirmed by our team before any reward is paid.
        </p>
        <div
          className="goal-meter"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={10}
          aria-valuenow={Math.min(a.referralInvited, 10)}
        >
          <span style={{ width: `${Math.min(a.referralInvited, 10) * 10}%` }} />
        </div>
        <p className="goal-count">
          <strong>{a.referralInvited} / 10</strong> for a prize
        </p>
        <div className="referral-stats">
          <div>
            <span>Sign-ups with your link</span>
            <strong>{a.referralInvited}</strong>
          </div>
          <div>
            <span>Your referral code</span>
            <strong>{a.profile?.referral_code}</strong>
          </div>
        </div>
      </div>
    </AccountLayout>
  );
}
