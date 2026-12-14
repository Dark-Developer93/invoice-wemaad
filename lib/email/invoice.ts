import { revalidateTag } from "next/cache";
import { sendEmail } from "@/lib/email/index";
import { buildInvoiceEmailAmountBreakdown } from "@/lib/email/invoiceAmountBreakdown";
import { formatCurrency } from "@/lib/formatCurrency";
import { formatDate } from "@/lib/formatDate";
import {
  calculateInvoiceTotals,
  type DiscountType,
  type InvoiceItem,
} from "@/lib/invoiceItems";
import { logEmailSent } from "@/lib/usage";
import {
  getInvoiceShareUrl,
  resolveInvoiceEmailCompanyLogoUrl,
} from "@/lib/urls";
import { createActionToken } from "@/lib/actionTokens";
import { Currency } from "@/types";
import prisma from "@/lib/db";
import { cacheTags } from "@/lib/cache";
import { resolveEmailLocale } from "@/lib/email/getEmailMessages";
import { isLocale, type Locale } from "@/i18n/config";
import { accentForBranding } from "@/lib/branding";
import { getPlanConfig } from "@/lib/planConfig";
import type { PlanType } from "@/lib/plans";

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
  items,
  taxRate,
  taxLabel,
  discountType,
  discountValue,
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
  items?: Array<Pick<InvoiceItem, "quantity" | "rate">>;
  taxRate?: number | null;
  taxLabel?: string | null;
  discountType?: DiscountType | null;
  discountValue?: number | null;
}) {
  try {
    const locale = await resolveInvoiceEmailLocale(userId, language);
    const shareUrl = invoiceLinkOverride ?? getInvoiceShareUrl(invoiceId);

    let resolvedClaimLink = claimPaidLink;
    if (templateName === "reminderInvoice" && !resolvedClaimLink) {
      const claimToken = createActionToken(invoiceId, "payment_claim");
      resolvedClaimLink = `${shareUrl}&claimToken=${encodeURIComponent(claimToken)}`;
    }

    const amountBreakdown =
      items && items.length > 0
        ? buildInvoiceEmailAmountBreakdown({
            items,
            taxRate,
            taxLabel,
            discountType,
            discountValue,
            currency,
            locale,
            totals: calculateInvoiceTotals({
              items,
              taxRate,
              discountType,
              discountValue,
            }),
          })
        : [];

    // Branding is best-effort — never block invoice delivery if plan/user lookup fails.
    let brandingVars: {
      brandAccentColor?: string;
      companyLogoUrl?: string;
      companyName?: string;
    } = {};
    try {
      const issuer = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          plan: true,
          companyName: true,
          companyLogoUrl: true,
          brandAccentColor: true,
        },
      });
      const planConfig = await getPlanConfig(
        (issuer?.plan ?? "FREE") as PlanType
      );
      if (planConfig.customBranding) {
        // Data-URI logos (stored for PDF) become a signed /api/logo/[userId]
        // URL so Gmail/Outlook can fetch real PNG/JPEG. SVG / missing logos
        // fall back to the WeMaAd PNG mark + company name text.
        const emailLogoUrl = resolveInvoiceEmailCompanyLogoUrl(
          userId,
          issuer?.companyLogoUrl
        );
        brandingVars = {
          brandAccentColor: accentForBranding(true, issuer?.brandAccentColor),
          ...(emailLogoUrl ? { companyLogoUrl: emailLogoUrl } : {}),
          ...(issuer?.companyName ? { companyName: issuer.companyName } : {}),
        };
      }
    } catch (brandingError) {
      console.error(
        `Failed to load branding for invoice email ${invoiceId}:`,
        brandingError
      );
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
        ...(amountBreakdown.length > 0 ? { amountBreakdown } : {}),
        ...(resolvedClaimLink ? { claimPaidLink: resolvedClaimLink } : {}),
        ...brandingVars,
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
