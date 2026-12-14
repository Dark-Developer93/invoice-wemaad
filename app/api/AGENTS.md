# /app/api

- Use `auth()` from `@/lib/auth` for session checks — **never** `requireUser()` / `requireAdmin()` (they `redirect()` and break route handlers).
- On failure: `NextResponse.json({ error: "..." }, { status: 401 | 403 | 404 | 500 })`.
- **No CRUD mutations** — create/update/delete via Server Actions in `app/actions/`.
- `params` is a `Promise` in Next.js 15 — always `await params` in dynamic routes.
- Routes:
  - `GET /api/invoice/[invoiceId]` — public PDF; verify expiring token/HMAC, then `loadInvoiceForSignedLink` + `renderInvoicePDF` from `@/lib/invoicePdf` (not the owner server action).
  - `GET /api/logo/[userId]` — public company logo for emails; HMAC `token` (no session); decode stored data URL to PNG/JPEG; long Cache-Control; 404 on bad token / missing / SVG.
  - `GET /api/dashboard/chart-data` · `GET /api/reports/export` — session via `auth()`.
  - `GET /api/cron/recurring-invoices` — `Authorization: Bearer ${CRON_SECRET}` only; calls `@/lib/processRecurringInvoices`.
  - `GET /api/cron/auto-reminders` — `Authorization: Bearer ${CRON_SECRET}` only; calls `@/lib/processAutoReminders`.
  - `POST /api/invoice/[invoiceId]/claim-paid` — public, HMAC claim/share token + rate limit; notifies the invoice issuer only.
  - `app/api/auth/[...nextauth]/` — NextAuth handlers; do not add business logic here.
