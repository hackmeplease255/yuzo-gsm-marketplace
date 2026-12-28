import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accountQuery, servicesQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { OrdersView } from "@/components/marketplace/orders/orders-view";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
export const Route = createFileRoute("/_authenticated/orders")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(accountQuery),
      context.queryClient.ensureQueryData(servicesQuery),
    ]);
  },
  head: () =>
    head(
      "My orders",
      "Manage your GSM orders, track fulfilment and view live rental expiry times.",
    ),
  component: Orders,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function Orders() {
  const { data: a } = useSuspenseQuery(accountQuery);
  const { data: s } = useSuspenseQuery(servicesQuery);
  return (
    <AccountLayout admin={a.isAdmin}>
      <OrdersView orders={a.orders} services={s} title />
    </AccountLayout>
  );
}
