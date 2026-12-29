import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ServiceDetailPage } from "@/components/marketplace/service-pages";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
import { servicesQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";

export const Route = createFileRoute("/services_/$slug")({
  loader: async ({ context, params }) => {
    const services = await context.queryClient.ensureQueryData(servicesQuery);
    const s = services.find((s) => s.slug === params.slug);
    if (!s) throw notFound();
    return s;
  },
  head: ({ loaderData }) =>
    head(
      loaderData?.name ?? "Service details",
      loaderData?.description ?? "Professional GSM services from TECHFIX UNLOCKER HUB.",
    ),
  component: ServiceDetail,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function ServiceDetail() {
  const { slug } = Route.useParams();
  // Keep the suspense boundary consistent with the loader.
  useSuspenseQuery(servicesQuery);
  return <ServiceDetailPage slug={slug} />;
}
