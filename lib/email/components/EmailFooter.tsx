import { Text } from "@react-email/components";

import { type Locale } from "@/i18n/config";
import { formatEmailMessage, getEmailMessages } from "../getEmailMessages";

const footer = {
  marginTop: "48px",
  textAlign: "center" as const,
  borderTop: "1px solid #e4e4e7",
  paddingTop: "24px",
};

const footerText = {
  margin: "4px 0",
  color: "#71717a",
  fontSize: "14px",
};

export function EmailFooter({ locale = "en" }: { locale?: Locale }) {
  const t = getEmailMessages(locale);
  return (
    <div style={footer}>
      <Text style={footerText}>
        {formatEmailMessage(t.footerRights, { year: new Date().getFullYear() })}
      </Text>
      <Text style={footerText}>{t.footerTagline}</Text>
    </div>
  );
}
