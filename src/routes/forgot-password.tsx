import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/marketplace/login/auth-form";
import { head } from "@/lib/marketplace";
export const Route = createFileRoute("/forgot-password")({
  head: () =>
    head(
      "Forgot password",
      "Request a secure password recovery link for your TECHFIX UNLOCKER HUB account.",
    ),
  component: () => <AuthForm mode="forgot" />,
});
