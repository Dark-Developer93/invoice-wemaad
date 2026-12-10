import { Heading, Link, Text } from "@react-email/components";

import { type Locale } from "@/i18n/config";

import { BidiIsolate } from "../components/BidiIsolate";
import { CairoPressEmailLayout } from "../components/CairoPressEmailLayout";
import {
  button,
  buttonContainer,
  details,
  h3,
  localizedHeading,
  noticeBox,
  text,
} from "../components/emailStyles";
import { toneColors } from "../components/emailTokens";
import { formatEmailMessageWithBidi } from "../formatEmailNodes";
import { formatEmailMessage, getEmailMessages } from "../getEmailMessages";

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
  const tone = toneColors("pending");
  const notice = noticeBox(locale, {
    background: tone.background,
    borderColor: tone.borderColor,
  });
  const greeting = issuerName
    ? formatEmailMessageWithBidi(t.hello, { name: issuerName })
    : t.helloThere;

  return (
    <CairoPressEmailLayout
      locale={locale}
      title={t.clientClaimSubject}
      previewText={formatEmailMessage(t.clientClaimPreview, {
        invoiceNumber,
        clientName,
      })}
      badgeLabel={t.clientClaimBadge}
      badgeBackground={tone.badgeBackground}
      badgeColor={tone.badgeColor}
    >
      <Heading as="h2" className="cp-text" style={localizedHeading(locale)}>
        {t.clientClaimHeading}
      </Heading>

      <Text className="cp-text" style={text}>
        {greeting}
      </Text>

      <div style={notice}>
        <Text className="cp-text" style={{ ...text, margin: 0 }}>
          {formatEmailMessageWithBidi(t.clientClaimBody, { clientName })}
        </Text>
      </div>

      <div className="cp-summary" style={details}>
        <Heading as="h3" style={h3}>
          {t.invoiceDetails}
        </Heading>
        <Text className="cp-text" style={text}>
          <strong>{t.invoiceNumber}:</strong>{" "}
          <BidiIsolate>#{invoiceNumber}</BidiIsolate>
        </Text>
        <Text className="cp-text" style={text}>
          <BidiIsolate>
            <strong>{invoiceName}</strong>
          </BidiIsolate>
        </Text>
        <Text className="cp-text" style={text}>
          <strong>{t.totalAmount}:</strong>{" "}
          <BidiIsolate>{invoiceAmount}</BidiIsolate>
        </Text>
        {note ? (
          <Text className="cp-text" style={text}>
            <strong>{t.clientClaimNoteLabel}:</strong>{" "}
            <BidiIsolate>{note}</BidiIsolate>
          </Text>
        ) : null}
      </div>

      <Text className="cp-text" style={text}>
        {t.clientClaimNextSteps}
      </Text>

      <div style={buttonContainer}>
        <Link href={dashboardLink} className="cp-btn" style={button}>
          {t.clientClaimCta}
        </Link>
      </div>
    </CairoPressEmailLayout>
  );
}
