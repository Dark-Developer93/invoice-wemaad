import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
  Button,
} from "@react-email/components";

import { localeDirection, type Locale } from "@/i18n/config";
import { EmailFooter } from "../components/EmailFooter";
import { EmailHeader } from "../components/EmailHeader";
import { getEmailMessages } from "../getEmailMessages";
import { container, content, localizedMain, noticeBox } from "../components/emailStyles";

interface WelcomeEmailProps {
  url: string;
  locale?: Locale;
}

export default function WelcomeEmail({ url, locale = "en" }: WelcomeEmailProps) {
  const t = getEmailMessages(locale);
  const notice = noticeBox(locale, { background: "#FEF3C7", borderColor: "#D97706" });

  return (
    <Html lang={locale} dir={localeDirection(locale)}>
      <Head>
        <title>{t.magicLinkSubject}</title>
      </Head>
      <Preview>{t.magicLinkPreview}</Preview>
      <Body style={localizedMain(locale)}>
        <Container style={container}>
          <EmailHeader
            badgeLabel={t.magicLinkBadge}
            badgeBackground="#ECFDF5"
            badgeColor="#059669"
            locale={locale}
          />

          <Section style={content}>
            <Heading style={heroText}>{t.magicLinkHeading}</Heading>

            <Text>{t.helloThere}</Text>

            <Text>{t.magicLinkIntro}</Text>

            <Section style={magicLinkBox}>
              <Text>{t.magicLinkReady}</Text>
              <Button style={button} href={url}>
                {t.magicLinkCta}
              </Button>
              <Text style={{ fontSize: "14px", color: "#64748B" }}>
                {t.magicLinkExpiry}
              </Text>
            </Section>

            <div style={{ ...notice, fontSize: "14px" }}>
              <Text style={{ margin: 0 }}>
                <strong>{t.securityNoticeLabel}</strong> {t.magicLinkSecurity}
              </Text>
            </div>

            <div style={features}>
              <div style={feature}>
                <div style={featureTitle}>{t.featureAnalyticsTitle}</div>
                <Text style={{ margin: 0 }}>{t.featureAnalyticsBody}</Text>
              </div>
              <div style={feature}>
                <div style={featureTitle}>{t.featureInvoicesTitle}</div>
                <Text style={{ margin: 0 }}>{t.featureInvoicesBody}</Text>
              </div>
            </div>

            <EmailFooter locale={locale} />
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const heroText = {
  fontSize: "32px",
  fontWeight: 600,
  margin: "24px 0",
  background: "linear-gradient(to right, #3B82F6, #14B8A6, #22C55E)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
};

const magicLinkBox = {
  backgroundColor: "#F8FAFC",
  border: "1px solid #E2E8F0",
  borderRadius: "8px",
  padding: "24px",
  margin: "24px 0",
  textAlign: "center" as const,
};

const button = {
  display: "inline-block",
  padding: "12px 32px",
  background: "linear-gradient(to right, #3B82F6, #14B8A6, #22C55E)",
  color: "#FFFFFF",
  textDecoration: "none",
  borderRadius: "6px",
  fontWeight: 500,
  margin: "16px 0",
  textAlign: "center" as const,
};

const features = {
  display: "grid",
  gridTemplateColumns: "repeat(2, 1fr)",
  gap: "16px",
  margin: "32px 0",
};

const feature = {
  padding: "16px",
  backgroundColor: "#F8FAFC",
  borderRadius: "8px",
};

const featureTitle = {
  fontWeight: 600,
  marginBottom: "8px",
  color: "#18181B",
};
