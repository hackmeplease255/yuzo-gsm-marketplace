import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accountQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { WalletView } from "@/components/marketplace/payments/wallet/WalletView";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
export const Route = createFileRoute("/_authenticated/wallet")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  head: () =>
    head(
      "Wallet & add balance",
      "View your wallet balance and submit verified mobile-money or bank deposits in TZS.",
    ),
  component: Wallet,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function Wallet() {
  const { data: a } = useSuspenseQuery(accountQuery);
  if (!a.wallet) return <PageNotFound />;
  return (
    <AccountLayout admin={a.isAdmin}>
      <WalletView wallet={a.wallet} deposits={a.deposits} transactions={a.transactions} />
    </AccountLayout>
  );
}
