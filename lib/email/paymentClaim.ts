import { render } from "@react-email/render";

import { sendEmail } from "@/lib/email/index";
import { formatCurrency } from "@/lib/formatCurrency";
import { resolveEmailLocale } from "@/lib/email/getEmailMessages";
import { getBaseUrl } from "@/lib/urls";
import { Currency } from "@/types";
import ClientPaymentClaimEmail from "@/lib/email/templates/clientPaymentClaim";
import { isLocale, type Locale } from "@/i18n/config";

/**
 * Notify the invoice issuer (app user who created the invoice) that a client
 * claimed they already paid. Never emails platform admins.
 * Does not count against the issuer's monthly client-email limit.
 */
export async function notifyIssuerOfPaymentClaim(opts: {
  issuerEmail: string;
  issuerName?: string | null;
  issuerLocale?: string | null;
  clientName: string;
  invoiceNumber: number;
  invoiceName: string;
  total: number;
  currency: string;
  note?: string | null;
}): Promise<void> {
  const locale: Locale = isLocale(opts.issuerLocale)
    ? opts.issuerLocale
    : resolveEmailLocale(opts.issuerLocale);

  await sendEmail({
    to: opts.issuerEmail,
    templateName: "clientPaymentClaim",
    locale,
    variables: {
      issuerName: opts.issuerName ?? undefined,
      clientName: opts.clientName,
      invoiceNumber: String(opts.invoiceNumber),
      invoiceName: opts.invoiceName,
      invoiceAmount: formatCurrency({
        amount: opts.total,
        currency: opts.currency as Currency,
        locale,
      }),
      note: opts.note ?? undefined,
      dashboardLink: `${getBaseUrl()}/dashboard/invoices`,
    },
  });
}

/** Used by unit tests to render without SMTP. */
export async function renderClientPaymentClaimEmailHtml(
  props: Parameters<typeof ClientPaymentClaimEmail>[0]
): Promise<string> {
  return render(ClientPaymentClaimEmail(props));
}
