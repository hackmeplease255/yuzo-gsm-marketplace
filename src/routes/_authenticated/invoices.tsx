import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accountQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { useSession } from "@/components/marketplace/login/session";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { InvoicesView } from "@/components/marketplace/invoices";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";

export const Route = createFileRoute("/_authenticated/invoices")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  head: () =>
    head(
      "My invoices",
      "Review your wallet top-up invoices, payment references and verified statuses.",
    ),
  component: Invoices,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function Invoices() {
  const { data: account } = useSuspenseQuery(accountQuery);
  const { user } = useSession();
  return (
    <AccountLayout admin={account.isAdmin}>
      <InvoicesView
        deposits={account.deposits}
        profileName={account.profile?.display_name ?? account.profile?.username ?? "Customer"}
        email={user?.email ?? ""}
      />
    </AccountLayout>
  );
}
