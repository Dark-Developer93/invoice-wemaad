import { type Locale } from "@/i18n/config";
import { InvoiceEmailProps } from "@/types";
import { InvoiceEmailTemplate } from "../components/InvoiceEmailTemplate";
import { getEmailMessages } from "../getEmailMessages";

export default function NewInvoiceEmail(
  props: InvoiceEmailProps & { locale?: Locale },
) {
  const locale = props.locale ?? "en";
  const t = getEmailMessages(locale);
  return (
    <InvoiceEmailTemplate
      locale={locale}
      title={t.newInvoiceSubject}
      previewText={`${t.newInvoiceHeading} #${props.invoiceNumber}`}
      badge={{ label: t.newInvoiceHeading, background: "#dbeafe", color: "#1d4ed8" }}
      heading={t.newInvoiceHeading}
      notice={{
        text: t.newInvoiceGreeting,
        background: "#eff6ff",
        borderColor: "#3b82f6",
      }}
      detailsHeading={t.invoiceDetails}
      bodyText={t.newInvoiceBody}
      buttonText={t.viewInvoice}
      clientName={props.clientName}
      invoiceNumber={props.invoiceNumber}
      invoiceDueDate={props.invoiceDueDate}
      invoiceAmount={props.invoiceAmount}
      invoiceLink={props.invoiceLink}
    />
  );
}
