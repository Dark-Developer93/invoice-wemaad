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
import { EmailFooter } from "../components/EmailFooter";
import { EmailHeader } from "../components/EmailHeader";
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
} from "../components/emailStyles";

export type ClientPaymentClaimEmailProps = {
  issuerName?: string;
  clientName: string;
  invoiceNumber: string;
  invoiceName: string;
  invoiceAmount: string;
  note?: string;
  dashboardLink: string;
  locale?: Locale;
};

export default function ClientPaymentClaimEmail({
  issuerName,
  clientName,
  invoiceNumber,
  invoiceName,
  invoiceAmount,
  note,
  dashboardLink,
  locale = "en",
}: ClientPaymentClaimEmailProps) {
  const t = getEmailMessages(locale);
  const notice = noticeBox(locale, {
    background: "#fff7ed",
    borderColor: "#ea580c",
  });
  const greeting = issuerName
    ? formatEmailMessage(t.hello, { name: issuerName })
    : t.helloThere;

  return (
    <Html lang={locale} dir={localeDirection(locale)}>
      <Head>
        <title>{t.clientClaimSubject}</title>
      </Head>
      <Preview>
        {formatEmailMessage(t.clientClaimPreview, {
          invoiceNumber,
          clientName,
        })}
      </Preview>
      <Body style={localizedMain(locale)}>
        <Container style={container}>
          <EmailHeader
            badgeLabel={t.clientClaimBadge}
            badgeBackground="#ffedd5"
            badgeColor="#c2410c"
            locale={locale}
          />
          <div style={content}>
            <Heading as="h2">{t.clientClaimHeading}</Heading>
            <Text style={text}>{greeting}</Text>
            <div style={notice}>
              <Text style={text}>
                {formatEmailMessage(t.clientClaimBody, { clientName })}
              </Text>
            </div>
            <div style={details}>
              <Heading as="h3" style={h3}>
                {t.invoiceDetails}
              </Heading>
              <Text style={text}>
                <strong>{t.invoiceNumber}:</strong> #{invoiceNumber}
              </Text>
              <Text style={text}>
                <strong>{invoiceName}</strong>
              </Text>
              <Text style={text}>
                <strong>{t.totalAmount}:</strong> {invoiceAmount}
              </Text>
              {note ? (
                <Text style={text}>
                  <strong>{t.clientClaimNoteLabel}:</strong> {note}
                </Text>
              ) : null}
            </div>
            <Text style={text}>{t.clientClaimNextSteps}</Text>
            <div style={buttonContainer}>
              <Link href={dashboardLink} style={button}>
                {t.clientClaimCta}
              </Link>
            </div>
            <EmailFooter locale={locale} />
          </div>
        </Container>
      </Body>
    </Html>
  );
}
