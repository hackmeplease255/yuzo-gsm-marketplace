import { createFileRoute } from "@tanstack/react-router";
import { AuthExperience } from "@/components/marketplace/login/auth-experience";
import { head } from "@/lib/marketplace";
export const Route = createFileRoute("/register")({
  head: () =>
    head(
      "Create an account",
      "Join TECHFIX UNLOCKER HUB for professional GSM licenses, tools and unlocking services.",
    ),
  component: () => <AuthExperience mode="register" presentation="page" />,
});
