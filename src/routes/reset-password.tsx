import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/marketplace/login/auth-form";
import { head } from "@/lib/marketplace";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    head("Reset your password", "Set a new password using your TECHFIX UNLOCKER HUB recovery link."),
  component: () => <AuthForm mode="reset" />,
});
