import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Code2, KeyRound, ShieldCheck } from "lucide-react";
import { accountQuery } from "@/lib/queries";
import { head, whatsapp } from "@/lib/marketplace";
import { useSession } from "@/components/marketplace/login/session";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { Button } from "@/components/ui/button";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";

export const Route = createFileRoute("/_authenticated/reseller-api")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  head: () => head("Reseller API", "Manage reseller API access for TECHFIX UNLOCKER HUB."),
  component: ResellerApi,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function ResellerApi() {
  const { data: account } = useSuspenseQuery(accountQuery);
  const { user } = useSession();

  return (
    <AccountLayout admin={account.isAdmin}>
      <div className="account-title">
        <div>
          <h1>Reseller API</h1>
          <p>Connect your own store or automation to TECHFIX UNLOCKER HUB.</p>
        </div>
        <Code2 className="text-primary" />
      </div>

      <div className="panel">
        <div className="panel-title">
          <h3>API credentials</h3>
          <KeyRound className="text-primary" size={18} />
        </div>
        <div className="api-status-card">
          <span className="status-chip status-pending">Not enabled</span>
          <h2>API access is not active for this account yet.</h2>
          <p>
            Reseller API keys are created only after a manual review. This page does not show a
            public key or a shared secret. Your account email is{" "}
            <strong>{user?.email ?? "your account email"}</strong>.
          </p>
        </div>
        <div className="api-info-grid">
          <div>
            <small>Account</small>
            <strong>{account.profile?.display_name ?? "TECHFIX customer"}</strong>
          </div>
          <div>
            <small>Status</small>
            <strong>Not enabled</strong>
          </div>
          <div>
            <small>Key</small>
            <strong>No active key</strong>
          </div>
        </div>
        <div className="notice mt-6">
          <strong>Need reseller access?</strong>
          <br />
          Contact support and tell us what you want to automate. We will confirm if reseller API
          access is available for your account.
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild className="gold-button">
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                "Hello, I want to request reseller API access for TECHFIX UNLOCKER HUB.",
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              Request access
            </a>
          </Button>
          <Button asChild variant="outline">
            <Link to="/support">
              <ShieldCheck />
              Support
            </Link>
          </Button>
        </div>
      </div>
    </AccountLayout>
  );
}
