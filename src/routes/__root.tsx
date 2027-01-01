import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import loadingCss from "../components/marketplace/home-page/loading/loading.css?url";
import { SessionProvider } from "@/components/marketplace/login/session";
import { MarketProvider } from "@/components/marketplace/other-features/market-provider";
import { QuickOrderProvider } from "@/components/marketplace/home-page/quick-order";
import { BootLoadingLayer, PageLoadingProvider } from "@/components/marketplace/home-page/loading";
import { Header } from "@/components/marketplace/home-page/header";
import { Footer } from "@/components/marketplace/home-page/footer";
import { MaintenanceScreen } from "@/components/admin/components/MaintenanceScreen";
import { Toaster } from "@/components/ui/sonner";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { getMaintenanceState, getPublicBranding } from "@/lib/admin/admin.functions";
import type { PublicBranding } from "@/lib/admin/admin.server";
import type { MaintenanceState } from "@/lib/maintenance";
import { BrandingProvider } from "@/components/marketplace/other-features/branding";
import { ThemeProvider } from "@/components/marketplace/theme";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

const THEME_BOOT_SCRIPT = `(function(){try{var k="tfx-theme";var s=localStorage.getItem(k);var d=s==="dark"||(s!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async (): Promise<{ maintenance: MaintenanceState; branding: PublicBranding }> => {
    const [maintenance, branding] = await Promise.all([
      getMaintenanceState(),
      getPublicBranding().catch(() => ({
        logoUrl: "",
        compactLogoUrl: "",
        faviconUrl: "",
        authArtworkUrl: "",
      })),
    ]);
    return { maintenance, branding };
  },
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "TECHFIX UNLOCKER HUB" },
      {
        name: "description",
        content: "Professional GSM unlocking, software licenses, tool rentals and firmware.",
      },
      { name: "author", content: "Lovable" },
      { property: "og:title", content: "TECHFIX UNLOCKER HUB" },
      {
        property: "og:description",
        content: "Professional GSM unlocking, software licenses, tool rentals and firmware.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "stylesheet",
        href: loadingCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap",
      },
    ],
    scripts: [{ children: THEME_BOOT_SCRIPT }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

/**
 * Supabase auth mails (signup confirmation, password recovery) fall back to the
 * project's default Site URL when the production domain is not on the auth
 * redirect allowlist, so the token lands on the Lovable preview host. Forward
 * those links to the public marketplace instead of stranding the customer in
 * the editor preview. Set VITE_APP_ORIGIN when the public domain changes.
 */
const PUBLIC_APP_ORIGIN =
  (import.meta.env["VITE_APP_ORIGIN"] as string | undefined)?.replace(/\/+$/, "") ||
  "https://techfixunlockerhub.shimbawifi.xyz";

function useAuthLinkBridge() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!/(^|\.)lovable\.(app|dev)$/i.test(window.location.hostname)) return;
    const hash = window.location.hash;
    if (!/(access_token|refresh_token|error_description)=/.test(hash)) return;
    const recovering = /(^|&)type=recovery(&|$)/.test(hash.replace(/^#/, ""));
    window.location.replace(
      `${PUBLIC_APP_ORIGIN}${recovering ? "/reset-password" : "/auth"}${hash}`,
    );
  }, []);
}

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { maintenance, branding } = Route.useLoaderData();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const adminArea = pathname === "/admin" || pathname.startsWith("/admin/");
  useAuthLinkBridge();

  useEffect(() => {
    if (!branding.faviconUrl || typeof document === "undefined") return;
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = branding.faviconUrl;
  }, [branding.faviconUrl]);

  // Global maintenance gate: every customer-facing route shows the notice,
  // including direct URLs and in-app navigations. Administrator routes stay
  // available so staff can manage prices and switch maintenance back off.
  if (maintenance.enabled && !adminArea) {
    return (
      <QueryClientProvider client={queryClient}>
        <BrandingProvider value={branding}>
          <MaintenanceScreen state={maintenance} />
          <Toaster richColors position="bottom-left" />
        </BrandingProvider>
      </QueryClientProvider>
    );
  }

  // The administrator console owns its full-screen layout.
  if (adminArea) {
    return (
      <QueryClientProvider client={queryClient}>
        <BrandingProvider value={branding}>
          <Outlet />
          <Toaster richColors position="top-right" />
        </BrandingProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      {/* First DOM node in the body: the branded loader paints before the page. */}
      <BootLoadingLayer />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <BrandingProvider value={branding}>
        <ThemeProvider>
          <SessionProvider>
            <MarketProvider>
              <QuickOrderProvider>
                <PageLoadingProvider>
                  <Header />
                  <main id="main-content" className="site-main">
                    <Outlet />
                  </main>
                  <Footer />
                  <Toaster richColors position="bottom-left" />
                </PageLoadingProvider>
              </QuickOrderProvider>
            </MarketProvider>
          </SessionProvider>
        </ThemeProvider>
      </BrandingProvider>
    </QueryClientProvider>
  );
}
