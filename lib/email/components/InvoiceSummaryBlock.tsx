import { Heading, Text } from "@react-email/components";

import { localeDirection, type Locale } from "@/i18n/config";

import { getEmailMessages } from "../getEmailMessages";
import { BidiIsolate } from "./BidiIsolate";
import { details, h3, text } from "./emailStyles";
import { emailTokens } from "./emailTokens";

type BreakdownLine = {
  label: string;
  value: string;
};

type InvoiceSummaryBlockProps = {
  locale?: Locale;
  invoiceNumber: string;
  invoiceDueDate: string;
  invoiceAmount: string;
  heading?: string;
  /** Optional amount lines above the grand total (subtotal / discount / tax). */
  amountBreakdown?: BreakdownLine[];
};

export function InvoiceSummaryBlock({
  locale = "en",
  invoiceNumber,
  invoiceDueDate,
  invoiceAmount,
  heading,
  amountBreakdown,
}: InvoiceSummaryBlockProps) {
  const t = getEmailMessages(locale);
  const rtl = localeDirection(locale) === "rtl";
  const align = rtl ? ("right" as const) : ("left" as const);
  const labelStyle = {
    ...text,
    margin: "0 0 4px 0",
    fontSize: "12px",
    color: emailTokens.inkMuted,
    letterSpacing: rtl ? "0" : "0.06em",
    textTransform: rtl ? ("none" as const) : ("uppercase" as const),
    textAlign: align,
  };
  const valueStyle = {
    ...text,
    margin: "0 0 14px 0",
    fontSize: "16px",
    fontWeight: 600,
    textAlign: align,
  };
  const lineLabelStyle = {
    ...text,
    margin: 0,
    fontSize: "13px",
    color: emailTokens.inkMuted,
    textAlign: align,
  };
  const lineValueStyle = {
    ...text,
    margin: 0,
    fontSize: "13px",
    fontWeight: 600,
    fontVariantNumeric: "tabular-nums" as const,
    textAlign: rtl ? ("left" as const) : ("right" as const),
  };

  return (
    <div className="cp-summary" style={{ ...details, textAlign: align }}>
      <Heading
        as="h3"
        style={{
          ...h3,
          textAlign: align,
          letterSpacing: rtl ? "0" : h3.letterSpacing,
        }}
      >
        {heading ?? t.invoiceDetails}
      </Heading>
      <table
        role="presentation"
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        style={{ borderCollapse: "collapse", width: "100%" }}
      >
        <tbody>
          <tr>
            <td style={{ padding: 0 }}>
              <Text style={labelStyle}>{t.invoiceNumber}</Text>
              <Text style={valueStyle}>
                <BidiIsolate>#{invoiceNumber}</BidiIsolate>
              </Text>
            </td>
          </tr>
          <tr>
            <td
              style={{
                padding: 0,
                borderTop: `1px solid ${emailTokens.border}`,
                paddingTop: "12px",
              }}
            >
              <Text style={labelStyle}>{t.totalAmount}</Text>
              {amountBreakdown && amountBreakdown.length > 0 ? (
                <table
                  role="presentation"
                  width="100%"
                  cellPadding={0}
                  cellSpacing={0}
                  style={{ borderCollapse: "collapse", width: "100%", marginBottom: "8px" }}
                >
                  <tbody>
                    {amountBreakdown.map((line) => (
                      <tr key={`${line.label}-${line.value}`}>
                        <td style={{ padding: "2px 0" }}>
                          <Text style={lineLabelStyle}>{line.label}</Text>
                        </td>
                        <td style={{ padding: "2px 0" }}>
                          <Text style={lineValueStyle}>
                            <BidiIsolate>{line.value}</BidiIsolate>
                          </Text>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
              <Text
                style={{
                  ...valueStyle,
                  fontSize: "22px",
                  fontVariantNumeric: "tabular-nums",
                  marginBottom: "14px",
                }}
              >
                <BidiIsolate>{invoiceAmount}</BidiIsolate>
              </Text>
            </td>
          </tr>
          <tr>
            <td
              style={{
                padding: 0,
                borderTop: `1px solid ${emailTokens.border}`,
                paddingTop: "12px",
              }}
            >
              <Text style={{ ...labelStyle, marginBottom: "4px" }}>{t.dueDate}</Text>
              <Text style={{ ...valueStyle, marginBottom: 0 }}>
                <BidiIsolate>{invoiceDueDate}</BidiIsolate>
              </Text>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
