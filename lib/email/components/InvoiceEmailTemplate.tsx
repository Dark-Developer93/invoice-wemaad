import { Heading, Link, Text } from "@react-email/components";

import { type Locale } from "@/i18n/config";

import { formatEmailMessageWithBidi } from "../formatEmailNodes";
import { getEmailMessages } from "../getEmailMessages";
import { CairoPressEmailLayout } from "./CairoPressEmailLayout";
import { InvoiceSummaryBlock } from "./InvoiceSummaryBlock";
import {
  button,
  buttonContainer,
  localizedHeading,
  noticeBox,
  text,
} from "./emailStyles";

type InvoiceEmailTemplateProps = {
  title: string;
  previewText: string;
  badge: { label: string; background: string; color: string };
  heading: string;
  notice: { text: string; background: string; borderColor: string };
  detailsHeading: string;
  bodyText: string;
  buttonText: string;
  clientName: string;
  invoiceNumber: string;
  invoiceDueDate: string;
  invoiceAmount: string;
  invoiceLink: string;
  locale?: Locale;
};

export function InvoiceEmailTemplate({
  title,
  previewText,
  badge,
  heading,
  notice,
  detailsHeading,
  bodyText,
  buttonText,
  clientName,
  invoiceNumber,
  invoiceDueDate,
  invoiceAmount,
  invoiceLink,
  locale = "en",
}: InvoiceEmailTemplateProps) {
  const t = getEmailMessages(locale);
  const noticeStyle = noticeBox(locale, {
    background: notice.background,
    borderColor: notice.borderColor,
  });

  return (
    <CairoPressEmailLayout
      locale={locale}
      title={title}
      previewText={previewText}
      badgeLabel={badge.label}
      badgeBackground={badge.background}
      badgeColor={badge.color}
    >
      <Heading as="h2" className="cp-text" style={localizedHeading(locale)}>
        {heading}
      </Heading>

      <Text className="cp-text" style={text}>
        {formatEmailMessageWithBidi(t.hello, { name: clientName })}
      </Text>

      <div style={noticeStyle}>
        <Text className="cp-text" style={{ ...text, margin: 0 }}>
          {notice.text}
        </Text>
      </div>

      <InvoiceSummaryBlock
        locale={locale}
        invoiceNumber={invoiceNumber}
        invoiceDueDate={invoiceDueDate}
        invoiceAmount={invoiceAmount}
        heading={detailsHeading}
      />

      <Text className="cp-text" style={text}>
        {bodyText}
      </Text>

      <div style={buttonContainer}>
        <Link href={invoiceLink} className="cp-btn" style={button}>
          {buttonText}
        </Link>
      </div>
    </CairoPressEmailLayout>
  );
}
