import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Text,
} from "@react-email/components";

import { localeDirection, type Locale } from "@/i18n/config";
import { ContactFormEmailProps } from "@/types";
import { EmailFooter } from "../components/EmailFooter";
import { EmailHeader } from "../components/EmailHeader";
import { formatEmailMessage, getEmailMessages } from "../getEmailMessages";
import {
  container,
  content,
  details,
  h3,
  localizedMain,
  noticeBox,
  text,
} from "../components/emailStyles";

export default function ContactFormEmail({
  firstName,
  lastName,
  email,
  message,
  locale = "en",
}: ContactFormEmailProps & { locale?: Locale }) {
  const t = getEmailMessages(locale);
  const notice = noticeBox(locale, { background: "#eff6ff", borderColor: "#3b82f6" });

  return (
    <Html lang={locale} dir={localeDirection(locale)}>
      <Head>
        <title>{t.contactSubject}</title>
      </Head>
      <Preview>
        {formatEmailMessage(t.contactPreview, { name: `${firstName} ${lastName}` })}
      </Preview>
      <Body style={localizedMain(locale)}>
        <Container style={container}>
          <EmailHeader
            badgeLabel={t.contactBadge}
            badgeBackground="#dbeafe"
            badgeColor="#1d4ed8"
            locale={locale}
          />

          <div style={content}>
            <Heading as="h2">{t.contactHeading}</Heading>

            <div style={notice}>
              <Text style={text}>{t.contactIntro}</Text>
            </div>

            <div style={details}>
              <Heading as="h3" style={h3}>
                {t.contactInfoHeading}
              </Heading>
              <Hr style={hr} />
              <Text style={text}>
                <strong>{t.contactName}:</strong> {firstName} {lastName}
              </Text>
              <Text style={text}>
                <strong>{t.contactEmail}:</strong> {email}
              </Text>
              <Text style={text}>
                <strong>{t.contactMessage}:</strong>
                <br />
                {message}
              </Text>
            </div>

            <EmailFooter locale={locale} />
          </div>
        </Container>
      </Body>
    </Html>
  );
}

const hr = {
  margin: "20px 0",
  borderColor: "#e4e4e7",
};
