import { addMonths, addQuarters, addYears } from "date-fns";
import { Prisma } from "@prisma/client";
import { revalidateTag } from "next/cache";

import { getUserUsage, isEmailLimitOk, type UserUsage } from "@/lib/usage";
import { dispatchInvoiceEmail } from "@/lib/email/invoice";
import { calculateInvoiceTotal, parseInvoiceItems } from "@/lib/invoiceItems";
import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";

// Deliberately NOT a "use server" module. When this lived as an exported
// server action, any client could invoke it with no auth and trigger invoice
// creation + emails. Callers must gate access themselves: the cron route
// (CRON_SECRET) or an admin-only action.

function computeNextRunAt(
  from: Date,
  interval: "MONTHLY" | "QUARTERLY" | "YEARLY"
): Date {
  if (interval === "MONTHLY") return addMonths(from, 1);
  if (interval === "QUARTERLY") return addQuarters(from, 1);
  return addYears(from, 1);
}

export interface ProcessRecurringInvoicesResult {
  processed: number;
  skippedAtLimit: number;
  failed: number;
  errors: string[];
}

export async function processRecurringInvoices(): Promise<ProcessRecurringInvoicesResult> {
  const now = new Date();
  const result: ProcessRecurringInvoicesResult = {
    processed: 0,
    skippedAtLimit: 0,
    failed: 0,
    errors: [],
  };

  const due = await prisma.recurringInvoice.findMany({
    where: { isActive: true, nextRunAt: { lte: now }, User: { isActive: true } },
    include: { client: { include: { contactPersons: { where: { isPrimary: true }, take: 1 } } } },
  });

  // In-memory only, for the best-effort email-limit check below (not the
  // invoice-limit check itself, which is re-verified fresh under lock).
  const emailUsageCache = new Map<string, UserUsage>();
  // Tracks which users' cached invoice/recurring-invoice lists need
  // invalidating — dedup'd so a user with several due invoices only gets
  // each tag revalidated once per run.
  const usersToInvalidate = new Set<string>();

  for (const recurring of due) {
    if (!recurring.userId) continue;
    const userId = recurring.userId;

    try {
      const nextRunAt = computeNextRunAt(recurring.nextRunAt, recurring.interval);
      const expired = !!recurring.endDate && nextRunAt > recurring.endDate;
      const items = parseInvoiceItems(recurring.items);
      const total = calculateInvoiceTotal(items);

      // Atomic: lock per-user, re-check the usage limit fresh, assign the next
      // invoice number, create the invoice, and advance the schedule, all in
      // one transaction. The advisory lock (released automatically at
      // transaction end) serializes this against both a concurrent manual
      // createInvoice call AND a second, overlapping cron invocation for the
      // same user — the previous per-run batched usage/number lookups could
      // both pass a stale check if two cron runs overlapped.
      const invoice = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;

        const usage = await getUserUsage(userId, tx);
        if (usage.invoiceLimit !== null && usage.invoicesThisMonth >= usage.invoiceLimit) {
          return null;
        }

        const last = await tx.invoice.findFirst({
          where: { userId },
          orderBy: { invoiceNumber: "desc" },
          select: { invoiceNumber: true },
        });
        const invoiceNumber = (last?.invoiceNumber ?? 0) + 1;

        const created = await tx.invoice.create({
          data: {
            invoiceName: recurring.invoiceName,
            total,
            status: "PENDING",
            date: now,
            dueDate: recurring.dueDate,
            fromName: recurring.fromName,
            fromEmail: recurring.fromEmail,
            fromAddress: recurring.fromAddress,
            currency: recurring.currency,
            invoiceNumber,
            invoiceNote: recurring.invoiceNote,
            items: items as Prisma.InputJsonValue,
            clientId: recurring.clientId,
            userId,
            recurringInvoiceId: recurring.id,
          },
        });

        await tx.recurringInvoice.update({
          where: { id: recurring.id },
          data: { nextRunAt, isActive: !expired },
        });

        return created;
      });

      if (!invoice) {
        result.skippedAtLimit++;
        continue;
      }
      result.processed++;
      usersToInvalidate.add(userId);

      const contact = recurring.client?.contactPersons[0];
      if (contact) {
        // Best-effort: fetches usage once per user and caches it across this
        // batch rather than trusting an in-loop counter, since the
        // authoritative invoice-limit check already happened under lock above.
        let emailUsage = emailUsageCache.get(userId);
        if (!emailUsage) {
          emailUsage = await getUserUsage(userId);
          emailUsageCache.set(userId, emailUsage);
        }

        if (isEmailLimitOk(emailUsage)) {
          emailUsage.emailsThisMonth++;
          dispatchInvoiceEmail({
            userId,
            clientName: recurring.client!.name,
            contactEmail: contact.email,
            templateName: "newInvoice",
            logType: "recurringInvoice",
            invoiceNumber: invoice.invoiceNumber,
            invoiceDueDate: now,
            total,
            currency: recurring.currency,
            invoiceId: invoice.id,
            notificationHref: "/dashboard/recurring-invoices",
          }).catch(() => { /* email is best-effort; failure creates an in-app notification */ });
        }
      }
    } catch (err) {
      result.failed++;
      const message = err instanceof Error ? err.message : String(err);
      result.errors.push(`${recurring.id}: ${message}`);
      console.error(`Failed to process recurring invoice ${recurring.id}:`, err);
    }
  }

  for (const userId of usersToInvalidate) {
    revalidateTag(cacheTags.invoices(userId));
    revalidateTag(cacheTags.recurringInvoices(userId));
  }

  return result;
}
