import { createFileRoute } from "@tanstack/react-router";
import { servicesQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { RentalServicePage, RentalServicePending } from "@/components/marketplace/rental-service";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";

export const Route = createFileRoute("/rental")({
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    head(
      "Tool Rental",
      "Browse real tool rental services on TECHFIX UNLOCKER HUB.",
    ),
  component: RentalServicePage,
  pendingComponent: RentalServicePending,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});