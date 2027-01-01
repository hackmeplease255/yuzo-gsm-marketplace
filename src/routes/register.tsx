import { createFileRoute } from "@tanstack/react-router";
import { AuthExperience } from "@/components/marketplace/login/auth-experience";
import { head } from "@/lib/marketplace";

type RegisterSearch = { returnTo?: string };

export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>): RegisterSearch => {
    const returnTo = search["returnTo"];
    return typeof returnTo === "string" ? { returnTo } : {};
  },
  head: () =>
    head(
      "Create an account",
      "Join TECHFIX UNLOCKER HUB for professional GSM licenses, tools and unlocking services.",
    ),
  component: function RegisterRoute() {
    const { returnTo } = Route.useSearch();
    return <AuthExperience mode="register" presentation="page" returnTo={returnTo} />;
  },
});
