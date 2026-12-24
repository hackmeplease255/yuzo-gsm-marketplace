import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administrator Console | TECHFIXUNLOCKER HUB" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Outlet,
});
