import { createFileRoute } from "@tanstack/react-router";
import { servicesQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { ImeiServicePage, ImeiServicePending } from "@/components/marketplace/imei-service";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";

export const Route = createFileRoute("/imei")({
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    head(
      "IMEI / SN Service",
      "Browse real IMEI and serial number services: network unlock, FRP, passcode erase and device services on TECHFIX UNLOCKER HUB.",
    ),
  component: ImeiServicePage,
  pendingComponent: ImeiServicePending,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
