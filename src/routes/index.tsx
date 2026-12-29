import { createFileRoute } from "@tanstack/react-router";
import { servicesQuery, orderStatsQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { HomePage } from "@/components/marketplace/home-page";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";

export const Route = createFileRoute("/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(servicesQuery),
      context.queryClient.ensureQueryData(orderStatsQuery),
    ]),
  head: () =>
    head(
      "Your GSM Services. Faster.",
      "TECHFIX UNLOCKER HUB: mobile unlocking, IMEI services, GSM tools, software licenses, tool rentals and firmware.",
    ),
  component: HomePage,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
