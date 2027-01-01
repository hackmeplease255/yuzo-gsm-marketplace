import { createFileRoute } from "@tanstack/react-router";
import { AuthExperience } from "@/components/marketplace/login/auth-experience";
import { head } from "@/lib/marketplace";

type AuthSearch = { returnTo?: string };

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => {
    const returnTo = search["returnTo"];
    return typeof returnTo === "string" ? { returnTo } : {};
  },
  head: () =>
    head(
      "Sign in",
      "Sign in to your TECHFIX UNLOCKER HUB account to manage GSM orders and wallet.",
    ),
  component: function AuthRoute() {
    const { returnTo } = Route.useSearch();
    return <AuthExperience mode="login" presentation="page" returnTo={returnTo} />;
  },
});
