import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";
import { readMaintenanceState } from "@/lib/admin/admin.server";
import { renderMaintenanceHtml } from "@/lib/maintenance-html";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

/**
 * Paths that must stay reachable while global maintenance mode is ON:
 * the administrator login/dashboard, payment webhooks/APIs, and static
 * assets (scripts, styles, fonts, images, Vite dev endpoints).
 */
function maintenanceBypass(pathname: string): boolean {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  if (pathname === "/api" || pathname.startsWith("/api/")) return true;
  if (
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/brands/") ||
    pathname.startsWith("/flags/") ||
    pathname.startsWith("/@") ||
    pathname.startsWith("/_") ||
    pathname.startsWith("/node_modules/") ||
    pathname.startsWith("/src/") ||
    pathname.startsWith("/.well-known/")
  )
    return true;
  // Any static file with an extension (css, js, svg, png, ico, txt, xml...).
  return /\.[a-zA-Z0-9]{1,8}$/.test(pathname);
}

/**
 * Hard server-side maintenance gate. Visitors hitting any customer page
 * (by link or direct URL) receive the maintenance screen with HTTP 503.
 * Server functions are excluded here because each operation is enforced in
 * PostgreSQL (place_order, claim_order, deposit/ticket/profile RLS) and
 * webhook payment confirmation must keep working during maintenance.
 */
const maintenanceMiddleware = createMiddleware().server(
  async ({ request, pathname, handlerType, next }) => {
    if (handlerType === "serverFn") return next();
    if (request.method !== "GET" && request.method !== "HEAD") return next();
    if (maintenanceBypass(pathname)) return next();

    const state = await readMaintenanceState(2500);
    if (!state.enabled) return next();

    const headers = {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "retry-after": "600",
      "x-robots-tag": "noindex, nofollow",
    };
    if (request.method === "HEAD") return new Response(null, { status: 503, headers });
    return new Response(renderMaintenanceHtml(state), { status: 503, headers });
  },
);

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// requestMiddleware runs on every request; functionMiddleware only on server functions, where
// client sendContext is unvalidated input. Append to these arrays, never replace them.
// Enabling Lovable Cloud adds functionMiddleware: [attachSupabaseAuth], the bearer token that
// requireSupabaseAuth server functions need. Add it by hand only if Lovable Cloud or a
// user-managed Supabase project is connected, no middleware here sets Authorization, and the
// project did not intentionally replace it.
export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [errorMiddleware, maintenanceMiddleware, csrfMiddleware],
}));
