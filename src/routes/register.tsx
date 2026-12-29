import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/marketplace/login/auth-form";
import { head } from "@/lib/marketplace";
export const Route = createFileRoute("/register")({
  head: () =>
    head(
      "Create an account",
      "Join TECHFIX UNLOCKER HUB for professional GSM licenses, tools and unlocking services.",
    ),
  component: () => <AuthForm mode="register" />,
});
