import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Text,
} from "@react-email/components";

import { localeDirection, type Locale } from "@/i18n/config";
import { SystemAlertEmailProps } from "@/types";
import { EmailFooter } from "../components/EmailFooter";
import { EmailHeader } from "../components/EmailHeader";
import { getEmailMessages } from "../getEmailMessages";
import {
  container,
  content,
  details,
  localizedMain,
  noticeBox,
  text,
} from "../components/emailStyles";
import { getBaseUrl } from "@/lib/urls";

export default function SystemAlertEmail({
  title,
  message,
  href,
  locale = "en",
}: SystemAlertEmailProps & { locale?: Locale }) {
  const t = getEmailMessages(locale);
  const notice = noticeBox(locale, { background: "#fef2f2", borderColor: "#ef4444" });

  return (
    <Html lang={locale} dir={localeDirection(locale)}>
      <Head>
        <title>{title}</title>
      </Head>
      <Preview>{title}</Preview>
      <Body style={localizedMain(locale)}>
        <Container style={container}>
          <EmailHeader
            badgeLabel={t.systemAlertBadge}
            badgeBackground="#fee2e2"
            badgeColor="#b91c1c"
            locale={locale}
          />

          <div style={content}>
            <Heading as="h2">{title}</Heading>

            <div style={notice}>
              <Text style={text}>{message}</Text>
            </div>

            {href && (
              <div style={details}>
                <Hr style={hr} />
                <Text style={text}>
                  <Link href={`${getBaseUrl()}${href}`}>{t.systemAlertViewAdmin}</Link>
                </Text>
              </div>
            )}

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
