import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/marketplace/login/auth-form";
import { head } from "@/lib/marketplace";
export const Route = createFileRoute("/auth")({
  head: () =>
    head("Sign in", "Sign in to your TECHFIX UNLOCKER HUB account to manage GSM orders and wallet."),
  component: () => <AuthForm mode="login" />,
});
