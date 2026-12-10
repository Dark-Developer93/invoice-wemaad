import { type Locale } from "@/i18n/config";
import { InvoiceEmailProps } from "@/types";
import { InvoiceEmailTemplate } from "../components/InvoiceEmailTemplate";
import { getEmailMessages } from "../getEmailMessages";

export default function UpdatedInvoiceEmail(
  props: InvoiceEmailProps & { locale?: Locale },
) {
  const locale = props.locale ?? "en";
  const t = getEmailMessages(locale);
  return (
    <InvoiceEmailTemplate
      locale={locale}
      title={t.updatedInvoiceSubject}
      previewText={`${t.updatedInvoiceHeading} #${props.invoiceNumber}`}
      badge={{ label: t.updatedInvoiceHeading, background: "#fef3c7", color: "#b45309" }}
      heading={t.updatedInvoiceHeading}
      notice={{
        text: t.updatedInvoiceGreeting,
        background: "#fef3c7",
        borderColor: "#b45309",
      }}
      detailsHeading={t.invoiceDetails}
      bodyText={t.updatedInvoiceBody}
      buttonText={t.viewInvoice}
      clientName={props.clientName}
      invoiceNumber={props.invoiceNumber}
      invoiceDueDate={props.invoiceDueDate}
      invoiceAmount={props.invoiceAmount}
      invoiceLink={props.invoiceLink}
    />
  );
}
