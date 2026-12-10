import { revalidateTag } from "next/cache";
import { sendEmail } from "@/lib/email/index";
import { formatCurrency } from "@/lib/formatCurrency";
import { formatDate } from "@/lib/formatDate";
import { logEmailSent } from "@/lib/usage";
import { getInvoiceShareUrl } from "@/lib/urls";
import { createActionToken } from "@/lib/actionTokens";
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
  claimPaidLink,
  invoiceLinkOverride,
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
  /** Invoice.language; falls back to the issuer's User.locale, then "en". */
  language?: string | null;
  notificationHref?: string;
  claimPaidLink?: string;
  invoiceLinkOverride?: string;
}) {
  try {
    const locale = await resolveInvoiceEmailLocale(userId, language);
    const shareUrl = invoiceLinkOverride ?? getInvoiceShareUrl(invoiceId);

    let resolvedClaimLink = claimPaidLink;
    if (templateName === "reminderInvoice" && !resolvedClaimLink) {
      const claimToken = createActionToken(invoiceId, "payment_claim");
      resolvedClaimLink = `${shareUrl}&claimToken=${encodeURIComponent(claimToken)}`;
    }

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
        invoiceLink: shareUrl,
        ...(resolvedClaimLink ? { claimPaidLink: resolvedClaimLink } : {}),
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
