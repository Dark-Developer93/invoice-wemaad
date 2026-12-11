import { Button, Heading, Text } from "@react-email/components";

import { localeDirection, type Locale } from "@/i18n/config";
import type { TeamInviteEmailProps } from "@/types";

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
import { formatEmailMessage, getEmailMessages } from "../getEmailMessages";

export default function TeamInviteEmail({
  inviterName,
  teamName,
  role,
  inviteUrl,
  expiresInDays,
  locale = "en",
}: TeamInviteEmailProps & { locale?: Locale }) {
  const t = getEmailMessages(locale);
  const rtl = localeDirection(locale) === "rtl";
  const tone = toneColors("success");
  const notice = noticeBox(locale, {
    background: tone.background,
    borderColor: tone.borderColor,
  });

  const roleLabel =
    role === "ADMIN"
      ? t.teamInviteRoleAdmin
      : role === "MEMBER"
        ? t.teamInviteRoleMember
        : t.teamInviteRoleViewer;

  return (
    <CairoPressEmailLayout
      locale={locale}
      title={t.teamInviteSubject}
      previewText={formatEmailMessage(t.teamInvitePreview, { teamName, inviterName })}
      badgeLabel={t.teamInviteBadge}
      badgeBackground={tone.badgeBackground}
      badgeColor={tone.badgeColor}
    >
      <Heading as="h2" className="cp-text" style={localizedHeading(locale)}>
        {t.teamInviteHeading}
      </Heading>

      <Text className="cp-text" style={text}>
        {formatEmailMessage(t.teamInviteIntro, { inviterName, teamName })}
      </Text>

      <div
        style={{
          ...details,
          textAlign: "center",
          borderTop: `3px solid ${emailTokens.cyan}`,
          direction: localeDirection(locale),
        }}
      >
        <Text className="cp-text" style={{ ...text, marginBottom: "8px" }}>
          <strong>{t.teamInviteTeamLabel}:</strong> {teamName}
        </Text>
        <Text className="cp-text" style={{ ...text, marginBottom: "16px" }}>
          <strong>{t.teamInviteRoleLabel}:</strong> {roleLabel}
        </Text>
        <Button href={inviteUrl} className="cp-btn" style={{ ...button, margin: "8px 0 16px" }}>
          {t.teamInviteCta}
        </Button>
        <Text className="cp-muted" style={{ ...mutedText, margin: 0 }}>
          {formatEmailMessage(t.teamInviteExpiry, { days: expiresInDays })}
        </Text>
      </div>

      <div style={{ ...notice, fontSize: "14px", textAlign: rtl ? "right" : "left" }}>
        <Text className="cp-text" style={{ ...text, margin: 0, fontSize: "14px" }}>
          <strong>{t.securityNoticeLabel}</strong> {t.teamInviteSecurity}
        </Text>
      </div>
    </CairoPressEmailLayout>
  );
}
