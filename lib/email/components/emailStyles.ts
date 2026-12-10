import { localeDirection, type Locale } from "@/i18n/config";

import { emailTokens } from "./emailTokens";

/** Web-safe stacks — Cairo Press type with email-client fallbacks. */
export const FONT_LTR =
  '"Barlow", "Helvetica Neue", Helvetica, Arial, sans-serif';
export const FONT_RTL =
  '"IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
export const FONT_DISPLAY_LTR =
  '"Playfair Display", Georgia, "Times New Roman", serif';

export const main = {
  fontFamily: FONT_LTR,
  lineHeight: 1.6,
  color: emailTokens.ink,
  backgroundColor: emailTokens.paper,
  margin: "0",
  padding: "0",
  width: "100%",
};

export const container = {
  maxWidth: "600px",
  width: "100%",
  margin: "0 auto",
  padding: "0",
  backgroundColor: emailTokens.cream,
  border: `1px solid ${emailTokens.border}`,
};

export const content = {
  padding: "8px 28px 28px",
};

export const text = {
  margin: "0 0 16px 0",
  color: emailTokens.ink,
  fontSize: "16px",
  lineHeight: "1.6",
};

export const mutedText = {
  ...text,
  color: emailTokens.inkMuted,
  fontSize: "14px",
};

export const details = {
  backgroundColor: emailTokens.creamSoft,
  borderRadius: "2px",
  padding: "16px",
  margin: "24px 0",
  border: `1px solid ${emailTokens.border}`,
};

export const h2 = {
  margin: "0 0 16px 0",
  color: emailTokens.ink,
  fontSize: "22px",
  fontWeight: 600,
  lineHeight: "1.3",
  fontFamily: FONT_DISPLAY_LTR,
};

export const h3 = {
  margin: "0 0 12px 0",
  color: emailTokens.ink,
  fontSize: "14px",
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
};

export const buttonContainer = {
  textAlign: "center" as const,
  margin: "28px 0",
};

export const button = {
  backgroundColor: emailTokens.ink,
  borderRadius: "0",
  color: emailTokens.onInk,
  fontSize: "13px",
  textDecoration: "none",
  textAlign: "center" as const,
  display: "inline-block",
  padding: "14px 28px",
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase" as const,
  border: `2px solid ${emailTokens.ink}`,
  lineHeight: "1.2",
};

export function localizedMain(locale: Locale) {
  const rtl = localeDirection(locale) === "rtl";
  return {
    ...main,
    fontFamily: rtl ? FONT_RTL : FONT_LTR,
    direction: localeDirection(locale),
    textAlign: rtl ? ("right" as const) : ("left" as const),
  };
}

export function localizedHeading(locale: Locale) {
  const rtl = localeDirection(locale) === "rtl";
  return {
    ...h2,
    fontFamily: rtl ? FONT_RTL : FONT_DISPLAY_LTR,
    letterSpacing: rtl ? "0" : undefined,
    textAlign: rtl ? ("right" as const) : ("left" as const),
  };
}

/** Accent bar on the reading-start edge of a notice box (flips for RTL). */
export function noticeBox(
  locale: Locale,
  { background, borderColor }: { background: string; borderColor: string },
) {
  const rtl = localeDirection(locale) === "rtl";
  const accent = `4px solid ${borderColor}`;
  return {
    backgroundColor: background,
    ...(rtl ? { borderRight: accent } : { borderLeft: accent }),
    padding: "16px",
    margin: "24px 0",
    borderRadius: "2px",
  };
}

/** Dark-mode friendly overrides for clients that honor prefers-color-scheme. */
export const darkModeCss = `
@media (prefers-color-scheme: dark) {
  .cp-body { background-color: ${emailTokens.panel} !important; color: ${emailTokens.paper} !important; }
  .cp-card { background-color: ${emailTokens.panelSoft} !important; border-color: #2A3140 !important; }
  .cp-text { color: ${emailTokens.paper} !important; }
  .cp-muted { color: #A8B0BD !important; }
  .cp-summary { background-color: ${emailTokens.panel} !important; border-color: #2A3140 !important; }
  .cp-btn { background-color: ${emailTokens.cyan} !important; border-color: ${emailTokens.cyan} !important; color: ${emailTokens.ink} !important; }
  .cp-footer { border-top-color: #2A3140 !important; }
  .cp-rule { background-color: ${emailTokens.cyan} !important; }
}
`.trim();
