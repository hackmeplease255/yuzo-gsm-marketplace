import { createFileRoute } from "@tanstack/react-router";
import { AuthExperience } from "@/components/marketplace/login/auth-experience";
import { head } from "@/lib/marketplace";
export const Route = createFileRoute("/auth")({
  head: () =>
    head("Sign in", "Sign in to your TECHFIX UNLOCKER HUB account to manage GSM orders and wallet."),
  component: () => <AuthExperience mode="login" presentation="page" />,
});
