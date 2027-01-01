import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accountQuery } from "@/lib/queries";
import { head } from "@/lib/marketplace";
import { AccountLayout } from "@/components/marketplace/dashboard/account-layout";
import { ProfileView } from "@/components/marketplace/customer-profile";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
export const Route = createFileRoute("/_authenticated/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(accountQuery),
  head: () =>
    head(
      "My profile",
      "Manage your TECHFIX UNLOCKER HUB profile, preferences and account security.",
    ),
  component: Profile,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function Profile() {
  const { data: a } = useSuspenseQuery(accountQuery);
  return (
    <AccountLayout admin={a.isAdmin}>
      <ProfileView />
    </AccountLayout>
  );
}
