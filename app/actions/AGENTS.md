# /app/actions

- Every file: `"use server"` directive at the top.
- Every action body: auth guard as the **first line** — `getRequiredUserId()`, `requireUser()`, or `requireAdmin()`.

### Exception — `generate-invoice.tsx`
- Not a form action; uses `auth()` from `@/lib/auth` (not session redirect helpers).
- Always scopes the invoice lookup to `session.user.id` — no skip-auth parameter (client-controlled).
- Public PDF API: `lib/invoicePdf` (`loadInvoiceForPdf` / `renderInvoicePDF`) after HMAC verification — not this action.

### Exception — recurring cron job
- `processRecurringInvoices` lives in `lib/processRecurringInvoices.ts` (not a server action).
- Callers: cron route (`CRON_SECRET`) or `adminProcessRecurringInvoices` (`requireAdmin`).
- Form actions: signature is `(prev: SubmissionResult<string[]> | null | undefined, formData: FormData)`. Parse with `parseWithZod(formData, { schema })` from `@conform-to/zod`.
- All DB queries include `userId` in `where`. Multi-step mutations use `prisma.$transaction`.
- Invoice/email creation: check `getUserUsage()` limits before acting.
- Email: `dispatchInvoiceEmail()` from `@/lib/email/invoice` — fire-and-forget (`.catch(() => {})`).
- Admin actions: call `revalidatePath()` on affected routes after mutations.
- Tests: `__tests__/<domain>.test.ts`. Mock `@/lib/session`, `@/lib/db`, `@/lib/usage`, `next/navigation`.
