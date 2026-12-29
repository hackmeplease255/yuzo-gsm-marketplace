import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administrator Console | TECHFIX UNLOCKER HUB" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Outlet,
});
