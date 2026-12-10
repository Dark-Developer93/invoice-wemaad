import { Link, Text } from "@react-email/components";

import { type Locale } from "@/i18n/config";

import { formatEmailMessage, getEmailMessages } from "../getEmailMessages";
import { mutedText } from "./emailStyles";
import { emailTokens } from "./emailTokens";

const SITE_URL = "https://wemaad.net";

/**
 * Standalone footer. Prefer CairoPressEmailLayout for full emails.
 */
export function EmailFooter({ locale = "en" }: { locale?: Locale }) {
  const t = getEmailMessages(locale);
  return (
    <div
      className="cp-footer"
      style={{
        marginTop: "32px",
        textAlign: "center",
        borderTop: `1px solid ${emailTokens.border}`,
        paddingTop: "20px",
      }}
    >
      <Text
        className="cp-muted"
        style={{ ...mutedText, margin: "0 0 6px 0", textAlign: "center" }}
      >
        {formatEmailMessage(t.footerRights, { year: new Date().getFullYear() })}
      </Text>
      <Text
        className="cp-muted"
        style={{ ...mutedText, margin: "0 0 10px 0", textAlign: "center" }}
      >
        {t.footerTagline}
      </Text>
      <Text style={{ ...mutedText, margin: 0, textAlign: "center" }}>
        <Link
          href={SITE_URL}
          style={{
            color: emailTokens.ink,
            textDecoration: "underline",
            fontWeight: 600,
            fontSize: "13px",
          }}
        >
          {t.footerSite}
        </Link>
      </Text>
    </div>
  );
}
