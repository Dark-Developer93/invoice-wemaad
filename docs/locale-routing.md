# Locale routing

## Choice

**Locale-prefixed everywhere for UI routes** (`/en/...`, `/ar/...`).

API routes (`/api/...`), Auth.js/magic-link pages (`/auth/verify`, `/auth/error`), signed invoice share pages (`/invoice/[id]`), share-error pages (`/share/error`), sitemap, robots, and hashed/static assets stay unprefixed. Emails must keep linking to `/auth/verify` and `/invoice/...` (see `lib/magicLink.ts`, `getInvoiceShareUrl`).

## Why not cookie-only for the dashboard?

Static marketing pages need `<html lang/dir>` without reading cookies (cookies force the whole tree dynamic). Putting `html`/`body` in `app/[locale]/layout.tsx` and nesting both marketing and app routes under `[locale]` lets public pages call `generateStaticParams` + `setRequestLocale` and prerender.

## Detection order (unprefixed → prefixed)

Handled by `next-intl` middleware (`i18n/routing.ts`):

1. `NEXT_LOCALE` cookie  
2. `Accept-Language`  
3. Default `en`

## Authed routes

`/dashboard` and `/admin` redirect to `/{locale}/dashboard` etc. Session cookie presence is still checked in middleware; real auth remains in layouts via `requireUser()` / `requireAdmin()`.

## Links & redirects

Prefer `@/i18n/navigation` (`Link`, `useRouter`, `usePathname`) and `redirectLocalized()` from `@/lib/i18nRedirect` so Server Actions / RSC redirects keep the locale prefix (bare `next/navigation` redirect URLs stick in the browser after actions). Bare `/login` still works via middleware redirect for full document navigations.
