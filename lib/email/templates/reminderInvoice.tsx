import { type Locale } from "@/i18n/config";
import { InvoiceEmailProps } from "@/types";

import { InvoiceEmailTemplate } from "../components/InvoiceEmailTemplate";
import { toneColors } from "../components/emailTokens";
import { getEmailMessages } from "../getEmailMessages";

export default function ReminderInvoiceEmail(
  props: InvoiceEmailProps & { locale?: Locale },
) {
  const locale = props.locale ?? "en";
  const t = getEmailMessages(locale);
  const tone = toneColors("overdue");
  return (
    <InvoiceEmailTemplate
      locale={locale}
      title={t.reminderSubject}
      previewText={`${t.reminderHeading} #${props.invoiceNumber}`}
      badge={{
        label: t.reminderHeading,
        background: tone.badgeBackground,
        color: tone.badgeColor,
      }}
      heading={t.reminderHeading}
      notice={{
        text: t.reminderGreeting,
        background: tone.background,
        borderColor: tone.borderColor,
      }}
      detailsHeading={t.invoiceDetails}
      bodyText={t.reminderBody}
      buttonText={t.viewInvoice}
      clientName={props.clientName}
      invoiceNumber={props.invoiceNumber}
      invoiceDueDate={props.invoiceDueDate}
      invoiceAmount={props.invoiceAmount}
      invoiceLink={props.invoiceLink}
      amountBreakdown={props.amountBreakdown}
      claimPaidLink={props.claimPaidLink}
      claimPaidButtonText={t.alreadyPaidButton}
      alreadyPaidHint={t.alreadyPaidHint}
      brandAccentColor={props.brandAccentColor}
      companyLogoUrl={props.companyLogoUrl}
      companyName={props.companyName}
    />
  );
}
