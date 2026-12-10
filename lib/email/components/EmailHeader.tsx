import { localeDirection, type Locale } from "@/i18n/config";
import { getEmailMessages } from "../getEmailMessages";

interface EmailHeaderProps {
  badgeLabel: string;
  badgeBackground: string;
  badgeColor: string;
  locale?: Locale;
}

const header = {
  marginBottom: "32px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
};

const brandBox = {
  border: "1px solid #0C0F16",
  padding: "6px 10px",
  display: "inline-block",
};

const brand = {
  fontSize: "12px",
  fontWeight: 600,
  letterSpacing: "0.16em",
  textTransform: "uppercase" as const,
  color: "#0C0F16",
  margin: 0,
};

const brandSub = {
  fontSize: "9px",
  letterSpacing: "0.2em",
  textTransform: "uppercase" as const,
  color: "#0C0F16",
  opacity: 0.7,
  margin: "2px 0 0 0",
};

const badgeBase = {
  display: "inline-block",
  padding: "6px 12px",
  borderRadius: "0",
  fontSize: "12px",
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
};

export function EmailHeader({
  badgeLabel,
  badgeBackground,
  badgeColor,
  locale = "en",
}: EmailHeaderProps) {
  const t = getEmailMessages(locale);
  return (
    <div style={{ ...header, direction: localeDirection(locale) }}>
      <div style={brandBox}>
        <p style={brand}>WeMaAd</p>
        <p style={brandSub}>{t.brandSub}</p>
      </div>
      <div style={{ ...badgeBase, backgroundColor: badgeBackground, color: badgeColor }}>
        {badgeLabel}
      </div>
    </div>
  );
}
