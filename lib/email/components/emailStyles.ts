import { localeDirection, type Locale } from "@/i18n/config";

export const main = {
  fontFamily: '"Barlow", Arial, sans-serif',
  lineHeight: 1.6,
  color: "#0C0F16",
  backgroundColor: "#F2EDE3",
};

export const container = {
  maxWidth: "600px",
  margin: "0 auto",
  padding: "32px 24px",
  backgroundColor: "#FFFcf7",
  borderRadius: "2px",
  border: "1px solid #D6CFC2",
};

export const content = {
  padding: "0 8px",
};

export const text = {
  margin: "16px 0",
  color: "#0C0F16",
  fontSize: "16px",
};

export const details = {
  backgroundColor: "#F7F2E8",
  borderRadius: "2px",
  padding: "16px",
  margin: "24px 0",
  border: "1px solid #D6CFC2",
};

export const h3 = {
  margin: "0 0 12px 0",
  color: "#0C0F16",
  fontSize: "16px",
};

export const buttonContainer = {
  textAlign: "center" as const,
  margin: "32px 0",
};

export const button = {
  backgroundColor: "#0C0F16",
  borderRadius: "0",
  color: "#F2EDE3",
  fontSize: "14px",
  textDecoration: "none",
  textAlign: "center" as const,
  display: "inline-block",
  padding: "12px 24px",
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
};

export function localizedMain(locale: Locale) {
  const rtl = localeDirection(locale) === "rtl";
  return {
    ...main,
    ...(rtl && { fontFamily: '"Cairo", Tahoma, Arial, sans-serif' }),
    direction: localeDirection(locale),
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
    borderRadius: rtl ? "8px 0 0 8px" : "0 8px 8px 0",
  };
}
