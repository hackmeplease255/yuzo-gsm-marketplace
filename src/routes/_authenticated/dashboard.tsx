import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accountQuery, servicesQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { DashboardView } from "@/components/marketplace/dashboard/dashboard-view";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
export const Route = createFileRoute("/_authenticated/dashboard")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(accountQuery),
      context.queryClient.ensureQueryData(servicesQuery),
    ]);
  },
  head: () =>
    head(
      "Your dashboard",
      "Track your GSM orders, wallet balance and account activity with TECHFIX UNLOCKER HUB.",
    ),
  component: Dashboard,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function Dashboard() {
  const { data: a } = useSuspenseQuery(accountQuery);
  const { data: services } = useSuspenseQuery(servicesQuery);
  if (!a.wallet) return <PageNotFound />;
  return (
    <AccountLayout admin={a.isAdmin}>
      <DashboardView
        name={a.profile?.display_name ?? "there"}
        wallet={a.wallet}
        orders={a.orders}
        transactions={a.transactions}
        services={services}
      />
    </AccountLayout>
  );
}
