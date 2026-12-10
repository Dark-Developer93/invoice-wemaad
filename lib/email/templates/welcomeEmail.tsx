import { Button, Heading, Text } from "@react-email/components";

import { localeDirection, type Locale } from "@/i18n/config";

import { CairoPressEmailLayout } from "../components/CairoPressEmailLayout";
import {
  button,
  details,
  localizedHeading,
  mutedText,
  noticeBox,
  text,
} from "../components/emailStyles";
import { emailTokens, toneColors } from "../components/emailTokens";
import { getEmailMessages } from "../getEmailMessages";

type WelcomeEmailProps = {
  url: string;
  locale?: Locale;
};

export default function WelcomeEmail({ url, locale = "en" }: WelcomeEmailProps) {
  const t = getEmailMessages(locale);
  const rtl = localeDirection(locale) === "rtl";
  const tone = toneColors("success");
  const notice = noticeBox(locale, {
    background: tone.background,
    borderColor: tone.borderColor,
  });

  return (
    <CairoPressEmailLayout
      locale={locale}
      title={t.magicLinkSubject}
      previewText={t.magicLinkPreview}
      badgeLabel={t.magicLinkBadge}
      badgeBackground={tone.badgeBackground}
      badgeColor={tone.badgeColor}
    >
      <Heading as="h2" className="cp-text" style={localizedHeading(locale)}>
        {t.magicLinkHeading}
      </Heading>

      <Text className="cp-text" style={text}>
        {t.helloThere}
      </Text>

      <Text className="cp-text" style={text}>
        {t.magicLinkIntro}
      </Text>

      <div
        style={{
          ...details,
          textAlign: "center",
          borderTop: `3px solid ${emailTokens.cyan}`,
        }}
      >
        <Text className="cp-text" style={{ ...text, marginBottom: "16px" }}>
          {t.magicLinkReady}
        </Text>
        <Button href={url} className="cp-btn" style={{ ...button, margin: "8px 0 16px" }}>
          {t.magicLinkCta}
        </Button>
        <Text className="cp-muted" style={{ ...mutedText, margin: 0 }}>
          {t.magicLinkExpiry}
        </Text>
      </div>

      <div style={{ ...notice, fontSize: "14px" }}>
        <Text className="cp-text" style={{ ...text, margin: 0, fontSize: "14px" }}>
          <strong>{t.securityNoticeLabel}</strong> {t.magicLinkSecurity}
        </Text>
      </div>

      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{
          borderCollapse: "collapse",
          width: "100%",
          margin: "28px 0 8px",
          direction: localeDirection(locale),
        }}
      >
        <tbody>
          <tr>
            <td
              width="50%"
              valign="top"
              style={{
                paddingRight: rtl ? "0" : "8px",
                paddingLeft: rtl ? "8px" : "0",
              }}
            >
              <div style={{ ...details, margin: 0 }}>
                <Text
                  className="cp-text"
                  style={{
                    ...text,
                    margin: "0 0 6px 0",
                    fontWeight: 600,
                    fontSize: "14px",
                  }}
                >
                  {t.featureAnalyticsTitle}
                </Text>
                <Text className="cp-muted" style={{ ...mutedText, margin: 0 }}>
                  {t.featureAnalyticsBody}
                </Text>
              </div>
            </td>
            <td
              width="50%"
              valign="top"
              style={{
                paddingLeft: rtl ? "0" : "8px",
                paddingRight: rtl ? "8px" : "0",
              }}
            >
              <div style={{ ...details, margin: 0 }}>
                <Text
                  className="cp-text"
                  style={{
                    ...text,
                    margin: "0 0 6px 0",
                    fontWeight: 600,
                    fontSize: "14px",
                  }}
                >
                  {t.featureInvoicesTitle}
                </Text>
                <Text className="cp-muted" style={{ ...mutedText, margin: 0 }}>
                  {t.featureInvoicesBody}
                </Text>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </CairoPressEmailLayout>
  );
}
