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
  /** Secondary CTA — client reports they already paid. */
  claimPaidLink?: string;
  claimPaidButtonText?: string;
  alreadyPaidHint?: string;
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
  claimPaidLink,
  claimPaidButtonText,
  alreadyPaidHint,
  locale = "en",
}: InvoiceEmailTemplateProps) {
  const t = getEmailMessages(locale);

  const noticeStyle = noticeBox(locale, {
    background: notice.background,
    borderColor: notice.borderColor,
  });

  const secondaryButton = {
    ...button,
    backgroundColor: "#ffffff",
    color: "#0C0F16",
    border: "1px solid #0C0F16",
  };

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

            {claimPaidLink ? (
              <>
                {alreadyPaidHint ? (
                  <Text style={text}>{alreadyPaidHint}</Text>
                ) : null}
                <div style={buttonContainer}>
                  <Link href={claimPaidLink} style={secondaryButton}>
                    {claimPaidButtonText ?? t.alreadyPaidButton}
                  </Link>
                </div>
              </>
            ) : null}

            <EmailFooter locale={locale} />
          </div>
        </Container>
      </Body>
    </Html>
  );
}
