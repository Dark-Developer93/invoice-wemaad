import { localeDirection, type Locale } from "@/i18n/config";

import { getEmailMessages } from "../getEmailMessages";
import { EmailMark } from "./EmailMark";
import { FONT_LTR, FONT_RTL } from "./emailStyles";
import { emailTokens } from "./emailTokens";

type EmailHeaderProps = {
  badgeLabel: string;
  badgeBackground: string;
  badgeColor: string;
  locale?: Locale;
};

/**
 * Standalone header (mark + brand + badge). Prefer CairoPressEmailLayout for
 * full emails; kept for templates that compose pieces manually.
 */
export function EmailHeader({
  badgeLabel,
  badgeBackground,
  badgeColor,
  locale = "en",
}: EmailHeaderProps) {
  const t = getEmailMessages(locale);
  const rtl = localeDirection(locale) === "rtl";
  const dir = localeDirection(locale);
  const align = rtl ? ("right" as const) : ("left" as const);
  const brandFont = rtl ? FONT_RTL : FONT_LTR;

  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      style={{
        borderCollapse: "collapse",
        width: "100%",
        marginBottom: "24px",
        direction: dir,
      }}
    >
      <tbody>
        <tr>
          <td align={align} valign="middle">
            <table
              role="presentation"
              cellPadding={0}
              cellSpacing={0}
              style={{ borderCollapse: "collapse", direction: dir }}
            >
              <tbody>
                <tr>
                  <td
                    valign="middle"
                    style={{
                      paddingRight: rtl ? undefined : "12px",
                      paddingLeft: rtl ? "12px" : undefined,
                    }}
                  >
                    <EmailMark size={40} />
                  </td>
                  <td valign="middle" style={{ textAlign: align }}>
                    <p
                      style={{
                        margin: 0,
                        fontSize: "14px",
                        fontWeight: 700,
                        letterSpacing: rtl ? "0" : "0.12em",
                        textTransform: rtl ? "none" : "uppercase",
                        color: emailTokens.ink,
                        fontFamily: brandFont,
                      }}
                    >
                      WeMaAd
                    </p>
                    <p
                      style={{
                        margin: "2px 0 0 0",
                        fontSize: "10px",
                        letterSpacing: rtl ? "0" : "0.16em",
                        textTransform: rtl ? "none" : "uppercase",
                        color: emailTokens.inkMuted,
                        fontFamily: brandFont,
                      }}
                    >
                      {t.brandSub}
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
          <td
            align={rtl ? "left" : "right"}
            valign="middle"
            style={{ whiteSpace: "nowrap" }}
          >
            <span
              style={{
                display: "inline-block",
                padding: "6px 12px",
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: rtl ? "0" : "0.08em",
                textTransform: rtl ? "none" : "uppercase",
                backgroundColor: badgeBackground,
                color: badgeColor,
                border: `1px solid ${badgeColor}`,
              }}
            >
              {badgeLabel}
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
