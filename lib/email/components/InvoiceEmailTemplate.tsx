import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from "@react-email/components";

import { localeDirection, type Locale } from "@/i18n/config";
import { EmailFooter } from "./EmailFooter";
import { EmailHeader } from "./EmailHeader";
import { formatEmailMessage, getEmailMessages } from "../getEmailMessages";
import {
  button,
  buttonContainer,
  container,
  content,
  details,
  h3,
  localizedMain,
  noticeBox,
  text,
} from "./emailStyles";

interface InvoiceEmailTemplateProps {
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
}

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
    <Html lang={locale} dir={localeDirection(locale)}>
      <Head>
        <title>{title}</title>
      </Head>
      <Preview>{previewText}</Preview>
      <Body style={localizedMain(locale)}>
        <Container style={container}>
          <EmailHeader
            badgeLabel={badge.label}
            badgeBackground={badge.background}
            badgeColor={badge.color}
            locale={locale}
          />

          <div style={content}>
            <Heading as="h2">{heading}</Heading>

            <Text style={text}>{formatEmailMessage(t.hello, { name: clientName })}</Text>

            <div style={noticeStyle}>
              <Text style={text}>{notice.text}</Text>
            </div>

            <div style={details}>
              <Heading as="h3" style={h3}>
                {detailsHeading}
              </Heading>
              <Text style={text}>
                <strong>{t.invoiceNumber}:</strong> #{invoiceNumber}
              </Text>
              <Text style={text}>
                <strong>{t.dueDate}:</strong> {invoiceDueDate}
              </Text>
              <Text style={text}>
                <strong>{t.totalAmount}:</strong> {invoiceAmount}
              </Text>
            </div>

            <Text style={text}>{bodyText}</Text>

            <div style={buttonContainer}>
              <Link href={invoiceLink} style={button}>
                {buttonText}
              </Link>
            </div>

            <EmailFooter locale={locale} />
          </div>
        </Container>
      </Body>
    </Html>
  );
}
