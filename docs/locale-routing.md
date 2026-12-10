# Locale routing

## Choice

**Locale-prefixed everywhere for UI routes** (`/en/...`, `/ar/...`).

API routes (`/api/...`), sitemap, robots, and hashed/static assets stay unprefixed.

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

Prefer `@/i18n/navigation` (`Link`, `redirect`, `useRouter`) so the active locale is preserved. Bare `/login` still works via middleware redirect.
