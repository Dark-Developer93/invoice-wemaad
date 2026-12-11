import { type Locale } from "@/i18n/config";
import { InvoiceEmailProps } from "@/types";

import { InvoiceEmailTemplate } from "../components/InvoiceEmailTemplate";
import { toneColors } from "../components/emailTokens";
import { getEmailMessages } from "../getEmailMessages";

export default function UpdatedInvoiceEmail(
  props: InvoiceEmailProps & { locale?: Locale },
) {
  const locale = props.locale ?? "en";
  const t = getEmailMessages(locale);
  const tone = toneColors("pending");
  return (
    <InvoiceEmailTemplate
      locale={locale}
      title={t.updatedInvoiceSubject}
      previewText={`${t.updatedInvoiceHeading} #${props.invoiceNumber}`}
      badge={{
        label: t.updatedInvoiceHeading,
        background: tone.badgeBackground,
        color: tone.badgeColor,
      }}
      heading={t.updatedInvoiceHeading}
      notice={{
        text: t.updatedInvoiceGreeting,
        background: tone.background,
        borderColor: tone.borderColor,
      }}
      detailsHeading={t.invoiceDetails}
      bodyText={t.updatedInvoiceBody}
      buttonText={t.viewInvoice}
      clientName={props.clientName}
      invoiceNumber={props.invoiceNumber}
      invoiceDueDate={props.invoiceDueDate}
      invoiceAmount={props.invoiceAmount}
      invoiceLink={props.invoiceLink}
      amountBreakdown={props.amountBreakdown}
      brandAccentColor={props.brandAccentColor}
      companyLogoUrl={props.companyLogoUrl}
      companyName={props.companyName}
    />
  );
}
