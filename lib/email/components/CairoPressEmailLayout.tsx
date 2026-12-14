import {
  Body,
  Container,
  Head,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";

import { localeDirection, type Locale } from "@/i18n/config";
import { resolveEmailCompanyLogoUrl } from "@/lib/branding";

import { formatEmailMessage, getEmailMessages } from "../getEmailMessages";
import { EmailMark } from "./EmailMark";
import {
  container,
  content,
  darkModeCss,
  FONT_LTR,
  FONT_RTL,
  localizedMain,
  mutedText,
} from "./emailStyles";
import { emailTokens } from "./emailTokens";

type CairoPressEmailLayoutProps = {
  locale?: Locale;
  title: string;
  previewText: string;
  badgeLabel: string;
  badgeBackground: string;
  badgeColor: string;
  children: ReactNode;
  /** Custom branding accent (Pro+) — colors the top rule. */
  brandAccentColor?: string;
  /**
   * Optional issuer logo. Only absolute https raster URLs are rendered;
   * data URIs / SVG / unsafe hosts fall back to the WeMaAd mark.
   */
  companyLogoUrl?: string;
  companyName?: string;
};

const SITE_URL = "https://wemaad.net";

/**
 * Shared Cairo Press shell for every transactional email:
 * cyan rule → mark + brand + badge → body → footer with wemaad.net.
 * Table-based / inline styles for Gmail, Outlook, and Apple Mail.
 */
export function CairoPressEmailLayout({
  locale = "en",
  title,
  previewText,
  badgeLabel,
  badgeBackground,
  badgeColor,
  children,
  brandAccentColor,
  companyLogoUrl,
  companyName,
}: CairoPressEmailLayoutProps) {
  const t = getEmailMessages(locale);
  const rtl = localeDirection(locale) === "rtl";
  const dir = localeDirection(locale);
  const align = rtl ? ("right" as const) : ("left" as const);
  const brandFont = rtl ? FONT_RTL : FONT_LTR;
  const ruleColor = brandAccentColor ?? emailTokens.cyan;
  const displayBrand = companyName?.trim() || "WeMaAd";
  const safeCompanyLogoUrl = resolveEmailCompanyLogoUrl(companyLogoUrl);
  const companyLogoAlt = companyName?.trim()
    ? `${companyName.trim()} logo`
    : "Company logo";

  const badgeStyle = {
    display: "inline-block",
    padding: "6px 12px",
    fontSize: "11px",
    fontWeight: 600,
    letterSpacing: rtl ? "0" : "0.08em",
    textTransform: rtl ? ("none" as const) : ("uppercase" as const),
    backgroundColor: badgeBackground,
    color: badgeColor,
    border: `1px solid ${badgeColor}`,
    whiteSpace: "nowrap" as const,
  };

  const brandNameStyle = {
    margin: "0",
    fontSize: "14px",
    fontWeight: 700,
    letterSpacing: rtl ? "0" : "0.12em",
    textTransform: rtl ? ("none" as const) : ("uppercase" as const),
    color: emailTokens.ink,
    fontFamily: brandFont,
    lineHeight: "1.2",
  };

  const brandSubStyle = {
    margin: "2px 0 0 0",
    fontSize: "10px",
    letterSpacing: rtl ? "0" : "0.16em",
    textTransform: rtl ? ("none" as const) : ("uppercase" as const),
    color: emailTokens.inkMuted,
    fontFamily: brandFont,
  };

  return (
    <Html lang={locale} dir={dir}>
      <Head>
        <title>{title}</title>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style>{darkModeCss}</style>
      </Head>
      <Preview>{previewText}</Preview>
      <Body className="cp-body" style={localizedMain(locale)}>
        <table
          role="presentation"
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          style={{
            borderCollapse: "collapse",
            width: "100%",
            backgroundColor: emailTokens.paper,
          }}
        >
          <tbody>
            <tr>
              <td align="center" style={{ padding: "24px 12px" }}>
                <Container className="cp-card" style={container}>
                  {/* Press rule — mirrors InvoicePDF topRule (brand accent when gated on) */}
                  <div
                    className="cp-rule"
                    style={{
                      height: "3px",
                      width: "100%",
                      backgroundColor: ruleColor,
                      lineHeight: "3px",
                      fontSize: "3px",
                    }}
                  >
                    &nbsp;
                  </div>

                  {/* Header: mark + brand | badge */}
                  <Section style={{ padding: "20px 28px 8px" }}>
                    <table
                      role="presentation"
                      width="100%"
                      cellPadding={0}
                      cellSpacing={0}
                      style={{ borderCollapse: "collapse", width: "100%", direction: dir }}
                    >
                      <tbody>
                        <tr>
                          <td
                            align={align}
                            valign="middle"
                            style={{ textAlign: align }}
                          >
                            <table
                              role="presentation"
                              cellPadding={0}
                              cellSpacing={0}
                              style={{
                                borderCollapse: "collapse",
                                direction: dir,
                              }}
                            >
                              <tbody>
                                <tr>
                                  <td
                                    valign="middle"
                                    style={{
                                      paddingInlineEnd: "12px",
                                      paddingRight: rtl ? undefined : "12px",
                                      paddingLeft: rtl ? "12px" : undefined,
                                    }}
                                  >
                                    {safeCompanyLogoUrl ? (
                                      <Img
                                        src={safeCompanyLogoUrl}
                                        width={40}
                                        height={40}
                                        alt={companyLogoAlt}
                                        style={{
                                          display: "block",
                                          border: "0",
                                          outline: "none",
                                          textDecoration: "none",
                                          maxWidth: "40px",
                                          maxHeight: "40px",
                                          objectFit: "contain",
                                        }}
                                      />
                                    ) : (
                                      <EmailMark size={40} />
                                    )}
                                  </td>
                                  <td valign="middle" style={{ textAlign: align }}>
                                    <p className="cp-text" style={brandNameStyle}>
                                      {displayBrand}
                                    </p>
                                    <p className="cp-muted" style={brandSubStyle}>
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
                            style={{
                              textAlign: rtl ? "left" : "right",
                              whiteSpace: "nowrap",
                            }}
                          >
                            <span style={badgeStyle}>{badgeLabel}</span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </Section>

                  <div style={content}>{children}</div>

                  {/* Footer */}
                  <Section
                    className="cp-footer"
                    style={{
                      marginTop: "8px",
                      borderTop: `1px solid ${emailTokens.border}`,
                      padding: "20px 28px 28px",
                      textAlign: "center",
                    }}
                  >
                    <Text
                      className="cp-muted"
                      style={{ ...mutedText, margin: "0 0 6px 0", textAlign: "center" }}
                    >
                      {formatEmailMessage(t.footerRights, {
                        year: new Date().getFullYear(),
                      })}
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
                  </Section>
                </Container>
              </td>
            </tr>
          </tbody>
        </table>
      </Body>
    </Html>
  );
}
