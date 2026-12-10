import { type Locale } from "@/i18n/config";
import { InvoiceEmailProps } from "@/types";
import { InvoiceEmailTemplate } from "../components/InvoiceEmailTemplate";
import { getEmailMessages } from "../getEmailMessages";

export default function ReminderInvoiceEmail(
  props: InvoiceEmailProps & { locale?: Locale },
) {
  const locale = props.locale ?? "en";
  const t = getEmailMessages(locale);
  return (
    <InvoiceEmailTemplate
      locale={locale}
      title={t.reminderSubject}
      previewText={`${t.reminderHeading} #${props.invoiceNumber}`}
      badge={{ label: t.reminderHeading, background: "#ffe4e6", color: "#be123c" }}
      heading={t.reminderHeading}
      notice={{
        text: t.reminderGreeting,
        background: "#ffe4e6",
        borderColor: "#be123c",
      }}
      detailsHeading={t.invoiceDetails}
      bodyText={t.reminderBody}
      buttonText={t.viewInvoice}
      clientName={props.clientName}
      invoiceNumber={props.invoiceNumber}
      invoiceDueDate={props.invoiceDueDate}
      invoiceAmount={props.invoiceAmount}
      invoiceLink={props.invoiceLink}
      claimPaidLink={props.claimPaidLink}
      claimPaidButtonText={t.alreadyPaidButton}
      alreadyPaidHint={t.alreadyPaidHint}
    />
  );
}
