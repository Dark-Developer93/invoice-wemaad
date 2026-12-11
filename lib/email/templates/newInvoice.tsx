import { type Locale } from "@/i18n/config";
import { InvoiceEmailProps } from "@/types";

import { InvoiceEmailTemplate } from "../components/InvoiceEmailTemplate";
import { toneColors } from "../components/emailTokens";
import { getEmailMessages } from "../getEmailMessages";

export default function NewInvoiceEmail(
  props: InvoiceEmailProps & { locale?: Locale },
) {
  const locale = props.locale ?? "en";
  const t = getEmailMessages(locale);
  const tone = toneColors("info");
  return (
    <InvoiceEmailTemplate
      locale={locale}
      title={t.newInvoiceSubject}
      previewText={`${t.newInvoiceHeading} #${props.invoiceNumber}`}
      badge={{
        label: t.newInvoiceHeading,
        background: tone.badgeBackground,
        color: tone.badgeColor,
      }}
      heading={t.newInvoiceHeading}
      notice={{
        text: t.newInvoiceGreeting,
        background: tone.background,
        borderColor: tone.borderColor,
      }}
      detailsHeading={t.invoiceDetails}
      bodyText={t.newInvoiceBody}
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
