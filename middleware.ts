import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";

import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

// Auth.js session strategy is "database" (Prisma-backed), which isn't
// Edge-runtime safe, so middleware can't call auth() directly here. Full
// session/role validation still happens in app/[locale]/dashboard/layout.tsx
// and app/[locale]/admin/layout.tsx via requireUser()/requireAdmin(). This
// middleware is a coarse defense-in-depth net: it rejects requests to
// protected routes that don't even carry a session cookie.
const SESSION_COOKIE_NAMES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
];

function hasSessionCookie(request: NextRequest): boolean {
  return SESSION_COOKIE_NAMES.some((name) => request.cookies.has(name));
}

function stripLocalePrefix(pathname: string): string {
  for (const locale of routing.locales) {
    if (pathname === `/${locale}`) return "/";
    if (pathname.startsWith(`/${locale}/`)) {
      return pathname.slice(locale.length + 1) || "/";
    }
  }
  return pathname;
}

function isProtectedPath(pathname: string): boolean {
  const path = stripLocalePrefix(pathname);
  return (
    path === "/dashboard" ||
    path.startsWith("/dashboard/") ||
    path === "/admin" ||
    path.startsWith("/admin/") ||
    path.startsWith("/api/dashboard/") ||
    path.startsWith("/api/reports/")
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // API, Auth.js/magic-link, signed invoice share pages, share-error pages,
  // and Next internals: no locale prefix. `/auth/verify`, `/invoice/[id]`,
  // and `/share/error` stay unprefixed — those are the URLs emailed/linked
  // to users.
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/auth/") ||
    pathname.startsWith("/invoice/") ||
    pathname.startsWith("/share/") ||
    pathname.startsWith("/_next/") ||
    pathname.includes(".")
  ) {
    if (isProtectedPath(pathname) && !hasSessionCookie(request)) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }
    return NextResponse.next();
  }

  if (isProtectedPath(pathname) && !hasSessionCookie(request)) {
    const loginUrl = new URL(`/${routing.defaultLocale}/login`, request.url);
    // Preserve the originally requested path for post-login UX if needed later.
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return intlMiddleware(request);
}

export const config = {
  // Match all pathnames except Next internals and static files with extensions.
  matcher: ["/((?!_next|.*\\..*).*)"],
};
