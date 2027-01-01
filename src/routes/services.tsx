import { createFileRoute } from "@tanstack/react-router";
import { servicesQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { ServiceCataloguePage } from "@/components/marketplace/service-catalogue";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";

export const Route = createFileRoute("/services")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { category?: string; q?: string; sort?: string } => ({
    ...(typeof s["category"] === "string" ? { category: s["category"] } : {}),
    ...(typeof s["q"] === "string" ? { q: s["q"] } : {}),
    ...(typeof s["sort"] === "string" ? { sort: s["sort"] } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    head(
      "Explore GSM Services",
      "Browse IMEI unlocking, GSM tool rental, licenses, credits and firmware on TECHFIX UNLOCKER HUB.",
    ),
  component: Services,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function Services() {
  const search = Route.useSearch();
  return <ServiceCataloguePage search={search} />;
}
