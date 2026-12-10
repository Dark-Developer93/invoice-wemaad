# /app/actions

- Every file: `"use server"` directive at the top.
- Every action body: auth guard as the **first line** — `getRequiredUserId()`, `requireUser()`, or `requireAdmin()`.

### Exception — `generate-invoice.tsx`
- Not a form action; uses `auth()` from `@/lib/auth` (not session redirect helpers).
- Always scopes via `loadOwnedInvoiceForPdf(invoiceId, session.user.id)` — never accepts a client `skipAuthCheck` flag.
- Public PDF API: after route-level token/HMAC verification, call `loadInvoiceForSignedLink` + `renderInvoicePDF` from `@/lib/invoicePdf` (that module is **not** a server action). Do not use an optional-userId loader that silently skips ownership.
- Recurring cron job: `processRecurringInvoices` lives in `@/lib/processRecurringInvoices` (not exported from a `"use server"` file). Cron + `adminProcessRecurringInvoices` only.
- Form actions: signature is `(prev: SubmissionResult<string[]> | null | undefined, formData: FormData)`. Parse with `parseWithZod(formData, { schema })` from `@conform-to/zod`.
- All DB queries include `userId` in `where`. Multi-step mutations use `prisma.$transaction`.
- Invoice/email creation: check `getUserUsage()` limits before acting.
- Email: `dispatchInvoiceEmail()` from `@/lib/email/invoice` — fire-and-forget (`.catch(() => {})`).
- Admin actions: call `revalidatePath()` on affected routes after mutations.
- Tests: `__tests__/<domain>.test.ts`. Mock `@/lib/session`, `@/lib/db`, `@/lib/usage`, `next/navigation`.
