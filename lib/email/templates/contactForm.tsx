import { Heading, Hr, Text } from "@react-email/components";

import { type Locale } from "@/i18n/config";
import { ContactFormEmailProps } from "@/types";

import { BidiIsolate } from "../components/BidiIsolate";
import { CairoPressEmailLayout } from "../components/CairoPressEmailLayout";
import {
  details,
  h3,
  localizedHeading,
  noticeBox,
  text,
} from "../components/emailStyles";
import { emailTokens, toneColors } from "../components/emailTokens";
import { formatEmailMessage, getEmailMessages } from "../getEmailMessages";

export default function ContactFormEmail({
  firstName,
  lastName,
  email,
  message,
  locale = "en",
}: ContactFormEmailProps & { locale?: Locale }) {
  const t = getEmailMessages(locale);
  const tone = toneColors("info");
  const notice = noticeBox(locale, {
    background: tone.background,
    borderColor: tone.borderColor,
  });
  const fullName = `${firstName} ${lastName}`;

  return (
    <CairoPressEmailLayout
      locale={locale}
      title={t.contactSubject}
      previewText={formatEmailMessage(t.contactPreview, { name: fullName })}
      badgeLabel={t.contactBadge}
      badgeBackground={tone.badgeBackground}
      badgeColor={tone.badgeColor}
    >
      <Heading as="h2" className="cp-text" style={localizedHeading(locale)}>
        {t.contactHeading}
      </Heading>

      <div style={notice}>
        <Text className="cp-text" style={{ ...text, margin: 0 }}>
          {t.contactIntro}
        </Text>
      </div>

      <div className="cp-summary" style={details}>
        <Heading as="h3" style={h3}>
          {t.contactInfoHeading}
        </Heading>
        <Hr style={{ margin: "16px 0", borderColor: emailTokens.border }} />
        <Text className="cp-text" style={text}>
          <strong>{t.contactName}:</strong>{" "}
          <BidiIsolate>{fullName}</BidiIsolate>
        </Text>
        <Text className="cp-text" style={text}>
          <strong>{t.contactEmail}:</strong>{" "}
          <BidiIsolate>{email}</BidiIsolate>
        </Text>
        <Text className="cp-text" style={{ ...text, marginBottom: 0 }}>
          <strong>{t.contactMessage}:</strong>
          <br />
          <BidiIsolate>{message}</BidiIsolate>
        </Text>
      </div>
    </CairoPressEmailLayout>
  );
}
