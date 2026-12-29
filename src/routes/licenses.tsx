import { createFileRoute } from "@tanstack/react-router";
import { servicesQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { LicensesServicePage, LicensesServicePending } from "@/components/marketplace/licenses-service";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";

export const Route = createFileRoute("/licenses")({
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    head(
      "Licenses & Credits",
      "Browse real tool licenses, credits and activation services on TECHFIX UNLOCKER HUB.",
    ),
  component: LicensesServicePage,
  pendingComponent: LicensesServicePending,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});