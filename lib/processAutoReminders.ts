import { revalidateTag } from "next/cache";
import { addDays } from "date-fns";

import { dispatchInvoiceEmail } from "@/lib/email/invoice";
import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";
import {
  parseInvoiceItems,
  taxDiscountFromRecord,
} from "@/lib/invoiceItems";
import { getUserUsage, isEmailLimitOk, type UserUsage } from "@/lib/usage";
import {
  canAutoRemindInvoice,
  hasReminderStepBeenSent,
  normalizeReminderSteps,
  selectReminderStepForToday,
} from "@/lib/reminders";
import { createActionToken } from "@/lib/actionTokens";
import { getInvoiceShareUrl } from "@/lib/urls";

export interface ProcessAutoRemindersResult {
  processed: number;
  skippedAtLimit: number;
  skippedIneligible: number;
  failed: number;
  errors: string[];
}

/**
 * Daily job: send automatic payment reminders to clients for invoices whose
 * configured step matches today. Each send counts against the invoice
 * issuer's monthly email limit (`isEmailLimitOk`). Stops for paid invoices,
 * per-invoice opt-out, and paused client payment claims.
 *
 * NOT a server action — call only from the CRON_SECRET-protected route.
 */
export async function processAutoReminders(
  now: Date = new Date()
): Promise<ProcessAutoRemindersResult> {
  const result: ProcessAutoRemindersResult = {
    processed: 0,
    skippedAtLimit: 0,
    skippedIneligible: 0,
    failed: 0,
    errors: [],
  };

  const issuers = await prisma.user.findMany({
    where: { isActive: true, autoRemindersEnabled: true },
    select: {
      id: true,
      autoReminderSteps: true,
    },
  });

  if (issuers.length === 0) return result;

  const emailUsageCache = new Map<string, UserUsage>();
  const usersToInvalidate = new Set<string>();

  for (const issuer of issuers) {
    const steps = normalizeReminderSteps(issuer.autoReminderSteps);

    const invoices = await prisma.invoice.findMany({
      where: {
        userId: issuer.id,
        status: "PENDING",
        autoRemindDisabled: false,
        remindersPaused: false,
      },
      include: {
        client: {
          include: {
            contactPersons: { where: { isPrimary: true }, take: 1 },
          },
        },
        reminderLogs: { select: { step: true } },
      },
    });

    for (const invoice of invoices) {
      try {
        const candidate = {
          status: invoice.status,
          date: invoice.date,
          dueDate: invoice.dueDate,
          autoRemindDisabled: invoice.autoRemindDisabled,
          remindersPaused: invoice.remindersPaused,
        };

        if (!canAutoRemindInvoice(candidate)) {
          result.skippedIneligible++;
          continue;
        }

        const step = selectReminderStepForToday(candidate, steps, now);
        if (step === null) continue;

        const sentSteps = invoice.reminderLogs.map((l) => l.step);
        if (hasReminderStepBeenSent(sentSteps, step)) {
          result.skippedIneligible++;
          continue;
        }

        const contact = invoice.client?.contactPersons[0];
        if (!invoice.client || !contact?.email) {
          result.skippedIneligible++;
          continue;
        }

        let emailUsage = emailUsageCache.get(issuer.id);
        if (!emailUsage) {
          emailUsage = await getUserUsage(issuer.id);
          emailUsageCache.set(issuer.id, emailUsage);
        }
        if (!isEmailLimitOk(emailUsage)) {
          result.skippedAtLimit++;
          continue;
        }

        // Atomic claim of this step — only the winner sends the email.
        const claimed = await prisma.$transaction(async (tx) => {
          const existing = await tx.reminderLog.findUnique({
            where: { invoiceId_step: { invoiceId: invoice.id, step } },
            select: { id: true },
          });
          if (existing) return false;

          await tx.reminderLog.create({
            data: {
              invoiceId: invoice.id,
              userId: issuer.id,
              step,
            },
          });
          await tx.invoice.update({
            where: { id: invoice.id, userId: issuer.id },
            data: {
              lastReminderAt: now,
              lastReminderStep: step,
            },
          });
          return true;
        });

        if (!claimed) {
          result.skippedIneligible++;
          continue;
        }

        const claimToken = createActionToken(invoice.id, "payment_claim");
        const shareUrl = getInvoiceShareUrl(invoice.id);
        const claimUrl = `${shareUrl}&claimToken=${encodeURIComponent(claimToken)}`;
        const absoluteDue = addDays(new Date(invoice.date), invoice.dueDate);

        emailUsage.emailsThisMonth++;
        emailUsageCache.set(issuer.id, emailUsage);

        const items = parseInvoiceItems(invoice.items);
        const taxDiscount = taxDiscountFromRecord(invoice);

        await dispatchInvoiceEmail({
          userId: issuer.id,
          clientName: invoice.client.name,
          contactEmail: contact.email,
          templateName: "reminderInvoice",
          logType: `autoReminder:${step}`,
          invoiceNumber: invoice.invoiceNumber,
          invoiceDueDate: absoluteDue,
          total: Number(invoice.total),
          currency: invoice.currency,
          invoiceId: invoice.id,
          language: invoice.language,
          claimPaidLink: claimUrl,
          invoiceLinkOverride: shareUrl,
          items,
          taxRate: taxDiscount.taxRate,
          taxLabel: invoice.taxLabel,
          discountType: taxDiscount.discountType,
          discountValue: taxDiscount.discountValue,
        });

        result.processed++;
        usersToInvalidate.add(issuer.id);
      } catch (err) {
        result.failed++;
        const msg = err instanceof Error ? err.message : String(err);
        result.errors.push(`invoice ${invoice.id}: ${msg}`);
        console.error(`Auto-reminder failed for invoice ${invoice.id}:`, err);
      }
    }
  }

  for (const userId of usersToInvalidate) {
    revalidateTag(cacheTags.invoices(userId));
  }

  return result;
}
