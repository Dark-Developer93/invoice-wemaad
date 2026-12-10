import { Heading, Link, Text } from "@react-email/components";

import { type Locale } from "@/i18n/config";
import { SystemAlertEmailProps } from "@/types";
import { getBaseUrl } from "@/lib/urls";

import { CairoPressEmailLayout } from "../components/CairoPressEmailLayout";
import {
  button,
  buttonContainer,
  details,
  localizedHeading,
  noticeBox,
  text,
} from "../components/emailStyles";
import { toneColors } from "../components/emailTokens";
import { getEmailMessages } from "../getEmailMessages";

export default function SystemAlertEmail({
  title,
  message,
  href,
  locale = "en",
}: SystemAlertEmailProps & { locale?: Locale }) {
  const t = getEmailMessages(locale);
  const tone = toneColors("overdue");
  const notice = noticeBox(locale, {
    background: tone.background,
    borderColor: tone.borderColor,
  });

  return (
    <CairoPressEmailLayout
      locale={locale}
      title={title}
      previewText={title}
      badgeLabel={t.systemAlertBadge}
      badgeBackground={tone.badgeBackground}
      badgeColor={tone.badgeColor}
    >
      <Heading as="h2" className="cp-text" style={localizedHeading(locale)}>
        {title}
      </Heading>

      <div style={notice}>
        <Text className="cp-text" style={{ ...text, margin: 0 }}>
          {message}
        </Text>
      </div>

      {href ? (
        <div className="cp-summary" style={details}>
          <div style={buttonContainer}>
            <Link href={`${getBaseUrl()}${href}`} className="cp-btn" style={button}>
              {t.systemAlertViewAdmin}
            </Link>
          </div>
        </div>
      ) : null}
    </CairoPressEmailLayout>
  );
}
