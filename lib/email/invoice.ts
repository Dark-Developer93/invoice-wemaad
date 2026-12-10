import { revalidateTag } from "next/cache";
import { sendEmail } from "@/lib/email/index";
import { formatCurrency } from "@/lib/formatCurrency";
import { formatDate } from "@/lib/formatDate";
import { logEmailSent } from "@/lib/usage";
import { getInvoiceUrl } from "@/lib/urls";
import { Currency } from "@/types";
import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";
import { resolveEmailLocale } from "@/lib/email/getEmailMessages";
import { isLocale, type Locale } from "@/i18n/config";

async function resolveInvoiceEmailLocale(
  userId: string,
  language?: string | null,
): Promise<Locale> {
  if (isLocale(language)) return language;
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { locale: true },
    });
    return resolveEmailLocale(user?.locale);
  } catch {
    return resolveEmailLocale();
  }
}

export async function dispatchInvoiceEmail({
  userId,
  clientName,
  contactEmail,
  templateName,
  logType,
  invoiceNumber,
  invoiceDueDate,
  total,
  currency,
  invoiceId,
  language,
  notificationHref = "/dashboard/invoices",
}: {
  userId: string;
  clientName: string;
  contactEmail: string;
  templateName: "newInvoice" | "updatedInvoice" | "reminderInvoice";
  logType?: string;
  invoiceNumber: number;
  invoiceDueDate: string | Date;
  total: number;
  currency: string;
  invoiceId: string;
  /** Invoice.language; falls back to the owner's User.locale, then "en". */
  language?: string | null;
  notificationHref?: string;
}) {
  try {
    const locale = await resolveInvoiceEmailLocale(userId, language);
    await sendEmail({
      to: contactEmail,
      templateName,
      locale,
      variables: {
        clientName,
        invoiceNumber: invoiceNumber.toString(),
        invoiceDueDate: formatDate.email(invoiceDueDate, locale),
        invoiceAmount: formatCurrency({
          amount: total,
          currency: currency as Currency,
          locale,
        }),
        invoiceLink: getInvoiceUrl(invoiceId),
      },
    });
    await logEmailSent(userId, logType ?? templateName, invoiceId);
  } catch (error) {
    console.error(`Failed to send ${templateName} email for invoice ${invoiceId}:`, error);
    await prisma.notification.create({
      data: {
        userId,
        title: "Email delivery failed",
        message: `Invoice email to ${clientName} could not be sent. Please resend manually.`,
        href: notificationHref,
      },
    }).then(() => {
      revalidateTag(cacheTags.notifications(userId));
    }).catch((notifError: unknown) => {
      console.error(`Failed to create notification for user ${userId}:`, notifError);
    });
    throw error;
  }
}
