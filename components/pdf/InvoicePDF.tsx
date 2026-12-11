import path from "path";
import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Font,
} from "@react-pdf/renderer";

import { formatCurrency } from "@/lib/formatCurrency";
import { Currency } from "@/types";
import { InvoiceWithRelations } from "@/lib/invoicePdf";
import {
  calculateInvoiceTotals,
  parseInvoiceItems,
  taxDiscountFromRecord,
} from "@/lib/invoiceItems";
import { pdfText } from "@/lib/pdfArabic";
import type { Locale } from "@/i18n/config";
import {
  getDisplayInvoiceStatus,
  getInvoiceDueDate,
} from "@/lib/invoiceStatus";
import {
  accentForBranding,
  isPdfSafeLogoSrc,
  WEMAAD_ACCENT,
} from "@/lib/branding";

Font.register({
  family: "NotoNaskhArabic",
  fonts: [
    {
      src: path.join(process.cwd(), "public/fonts/NotoNaskhArabic-Regular.ttf"),
      fontWeight: 400,
    },
    {
      src: path.join(process.cwd(), "public/fonts/NotoNaskhArabic-Bold.ttf"),
      fontWeight: 700,
    },
  ],
});

// Default hyphenation inserts soft breaks that split Arabic letter runs.
Font.registerHyphenationCallback((word: string) => [word]);

const LABELS = {
  en: {
    invoice: "INVOICE",
    statusPaid: "PAID",
    statusPending: "PENDING",
    statusOverdue: "OVERDUE",
    invoiceNumber: "Invoice no.",
    taxId: "Tax ID",
    invoiceDate: "Date",
    dueDate: "Due",
    from: "From",
    to: "Bill to",
    description: "Description",
    qty: "Qty",
    rate: "Rate",
    amount: "Amount",
    subtotal: "Subtotal",
    discount: "Discount",
    tax: "Tax",
    total: "Total",
    payment: "Payment details",
    bankName: "Bank",
    accountName: "Account name",
    accountNo: "Account no.",
    swift: "SWIFT",
    iban: "IBAN",
    footer: "WeMaAd Invoice",
  },
  ar: {
    invoice: "فاتورة",
    statusPaid: "مدفوعة",
    statusPending: "قيد الانتظار",
    statusOverdue: "متأخرة",
    invoiceNumber: "رقم الفاتورة",
    taxId: "الرقم الضريبي",
    invoiceDate: "التاريخ",
    dueDate: "الاستحقاق",
    from: "من",
    to: "إلى",
    description: "الوصف",
    qty: "الكمية",
    rate: "السعر",
    amount: "المبلغ",
    subtotal: "المجموع الفرعي",
    discount: "الخصم",
    tax: "الضريبة",
    total: "الإجمالي",
    payment: "تفاصيل الدفع",
    bankName: "البنك",
    accountName: "اسم الحساب",
    accountNo: "رقم الحساب",
    swift: "سويفت",
    iban: "آيبان",
    footer: "وي ماد إنفويس",
  },
} as const;

function createStyles(isAr: boolean, accentColor: string = WEMAAD_ACCENT) {
  const row = isAr ? ("row-reverse" as const) : ("row" as const);
  const alignStart = isAr ? ("flex-end" as const) : ("flex-start" as const);
  const alignEnd = isAr ? ("flex-start" as const) : ("flex-end" as const);
  const textAlign = isAr ? ("right" as const) : ("left" as const);
  const textAlignEnd = isAr ? ("left" as const) : ("right" as const);

  return StyleSheet.create({
    page: {
      padding: 36,
      fontFamily: isAr ? "NotoNaskhArabic" : "Helvetica",
      fontSize: 10,
      color: "#0C0F16",
      backgroundColor: "#FBF8F2",
    },
    topRule: {
      height: 2,
      backgroundColor: accentColor,
      marginBottom: 20,
    },
    header: {
      flexDirection: row,
      justifyContent: "space-between",
      marginBottom: 22,
      alignItems: "flex-start",
    },
    brandBox: {
      borderWidth: 1,
      borderColor: "#0C0F16",
      paddingVertical: 6,
      paddingHorizontal: 8,
    },
    brandText: {
      fontSize: 11,
      // Never letter-space Arabic — it disconnects joining forms.
      letterSpacing: isAr ? 0 : 2,
      textTransform: isAr ? "none" : "uppercase",
      textAlign,
    },
    brandSub: {
      fontSize: 8,
      letterSpacing: isAr ? 0 : 1.5,
      marginTop: 2,
      opacity: 0.7,
      textTransform: isAr ? "none" : "uppercase",
      textAlign,
    },
    title: {
      fontSize: 22,
      letterSpacing: isAr ? 0 : 1,
      textAlign: textAlignEnd,
    },
    statusBadge: {
      marginTop: 8,
      paddingVertical: 3,
      paddingHorizontal: 10,
      borderWidth: 1.5,
      alignSelf: alignEnd,
      fontSize: 9,
      letterSpacing: isAr ? 0 : 1.5,
    },
    statusPaid: {
      borderColor: "#2F6B4F",
      color: "#2F6B4F",
    },
    statusPending: {
      borderColor: "#B8841A",
      color: "#B8841A",
    },
    statusOverdue: {
      borderColor: "#B42318",
      color: "#B42318",
    },
    metaRow: {
      flexDirection: row,
      marginBottom: 4,
    },
    metaLabel: {
      width: 90,
      color: "#5C5A55",
      fontSize: 9,
      textAlign,
    },
    metaValue: {
      fontSize: 10,
      textAlign,
    },
    sections: {
      flexDirection: row,
      gap: 16,
      marginTop: 18,
      marginBottom: 18,
    },
    section: {
      flex: 1,
      borderWidth: 0.5,
      borderColor: "#C9C2B4",
      padding: 12,
      backgroundColor: "#FFFFFF",
    },
    sectionTitle: {
      fontSize: 9,
      letterSpacing: isAr ? 0 : 1.2,
      textTransform: isAr ? "none" : "uppercase",
      marginBottom: 8,
      color: "#5C5A55",
      textAlign,
    },
    sectionLine: {
      fontSize: 10,
      marginBottom: 3,
      textAlign,
    },
    tableHeader: {
      flexDirection: row,
      borderBottomWidth: 1,
      borderColor: "#0C0F16",
      paddingBottom: 6,
      marginBottom: 4,
    },
    tableRow: {
      flexDirection: row,
      borderBottomWidth: 0.5,
      borderColor: "#D6CFC2",
      paddingVertical: 7,
    },
    colDesc: { flex: 1.4, textAlign },
    colQty: { width: 48, textAlign: textAlignEnd },
    colRate: { width: 78, textAlign: textAlignEnd },
    colAmount: { width: 78, textAlign: textAlignEnd },
    th: {
      fontSize: 8,
      letterSpacing: isAr ? 0 : 1,
      textTransform: isAr ? "none" : "uppercase",
      color: "#5C5A55",
    },
    totalsBlock: {
      marginTop: 10,
      paddingTop: 8,
      borderTopWidth: 1,
      borderColor: "#0C0F16",
      alignItems: alignEnd,
    },
    totalsInner: {
      width: 220,
    },
    totalLine: {
      flexDirection: row,
      justifyContent: "space-between",
      marginBottom: 4,
    },
    totalLabel: {
      fontSize: 9,
      letterSpacing: isAr ? 0 : 1,
      textTransform: isAr ? "none" : "uppercase",
      color: "#5C5A55",
    },
    totalValue: {
      fontSize: 10,
      textAlign: textAlignEnd,
      width: 100,
    },
    totalRow: {
      flexDirection: row,
      justifyContent: "space-between",
      marginTop: 4,
      paddingTop: 6,
      borderTopWidth: 0.5,
      borderColor: "#0C0F16",
    },
    totalAmountLabel: {
      fontSize: 10,
      letterSpacing: isAr ? 0 : 1,
      textTransform: isAr ? "none" : "uppercase",
      fontWeight: 700,
    },
    totalAmount: {
      fontSize: 11,
      fontWeight: 700,
      width: 100,
      textAlign: textAlignEnd,
    },
    paymentBlock: {
      flexDirection: row,
      marginTop: 22,
      justifyContent: "space-between",
      alignItems: "flex-start",
    },
    paymentSection: {
      flex: 1,
      marginHorizontal: 8,
    },
    paymentRow: {
      flexDirection: row,
      marginBottom: 4,
    },
    paymentLabel: {
      width: 90,
      color: "#5C5A55",
      fontSize: 9,
      textAlign,
    },
    paymentValue: {
      flex: 1,
      fontSize: 10,
      textAlign,
    },
    stamp: {
      width: 110,
      height: 110,
      objectFit: "contain",
    },
    footer: {
      position: "absolute",
      bottom: 28,
      left: 36,
      right: 36,
      borderTopWidth: 0.5,
      borderColor: "#C9C2B4",
      paddingTop: 8,
      flexDirection: row,
      justifyContent: "space-between",
    },
    footerText: {
      fontSize: 8,
      color: "#8A857A",
      textAlign,
    },
    logo: {
      maxWidth: 160,
      maxHeight: 48,
      objectFit: "contain",
      alignSelf: alignStart,
    },
  });
}

export function InvoicePDF({
  invoice,
  showCustomBranding = false,
}: {
  invoice: InvoiceWithRelations;
  /** When false, logo/stamp URLs stay stored but are not rendered (plan gate). */
  showCustomBranding?: boolean;
}) {
  const language = (invoice.language === "ar" ? "ar" : "en") as Locale;
  const isAr = language === "ar";
  const L = LABELS[language];
  const items = parseInvoiceItems(invoice.items);
  const taxDiscount = taxDiscountFromRecord(invoice);
  const totals = calculateInvoiceTotals({ items, ...taxDiscount });
  const taxRate = Number(invoice.taxRate ?? 0);
  const discountValue = Number(invoice.discountValue ?? 0);
  const taxLineLabel = invoice.taxLabel?.trim() || L.tax;
  const accentColor = accentForBranding(
    showCustomBranding,
    invoice.User?.brandAccentColor
  );
  const styles = createStyles(isAr, accentColor);
  const t = (value: string | null | undefined) => pdfText(value, language);

  const invoiceDate = new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-US", {
    dateStyle: "long",
  }).format(new Date(invoice.date));

  const due = getInvoiceDueDate(invoice);
  const formattedDueDate = new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-US", {
    dateStyle: "long",
  }).format(due);
  const displayStatus = getDisplayInvoiceStatus(invoice);
  const statusLabel =
    displayStatus === "PAID"
      ? L.statusPaid
      : displayStatus === "OVERDUE"
        ? L.statusOverdue
        : L.statusPending;
  const statusStyle =
    displayStatus === "PAID"
      ? styles.statusPaid
      : displayStatus === "OVERDUE"
        ? styles.statusOverdue
        : styles.statusPending;

  const brandName =
    invoice.User?.companyName || (isAr ? "وي ماد" : "WeMaAd");
  const logoSrc = invoice.User?.companyLogoUrl ?? null;
  // Only embed PDF-safe rasters — SVG/WebP data URLs must not crash pdfkit.
  const showLogo =
    showCustomBranding && isPdfSafeLogoSrc(logoSrc);
  const showStamp = showCustomBranding && Boolean(invoice.User?.stampsUrl);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.topRule} />

        <View style={styles.header}>
          <View>
            {showLogo ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf Image has no alt
              <Image style={styles.logo} src={invoice.User!.companyLogoUrl!} />
            ) : (
              <View style={styles.brandBox}>
                <Text style={styles.brandText}>{t(brandName)}</Text>
                <Text style={styles.brandSub}>{t(L.invoice)}</Text>
              </View>
            )}
          </View>
          <View>
            <Text style={styles.title}>{t(L.invoice)}</Text>
            <View style={[styles.statusBadge, statusStyle]}>
              <Text>{t(statusLabel)}</Text>
            </View>
          </View>
        </View>

        <View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>{t(L.invoiceNumber)}</Text>
            <Text style={styles.metaValue}>#{invoice.invoiceNumber}</Text>
          </View>
          {invoice.User?.companyTaxId ? (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>{t(L.taxId)}</Text>
              <Text style={styles.metaValue}>
                {t(invoice.User.companyTaxId)}
              </Text>
            </View>
          ) : null}
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>{t(L.invoiceDate)}</Text>
            <Text style={styles.metaValue}>{t(invoiceDate)}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>{t(L.dueDate)}</Text>
            <Text style={styles.metaValue}>{t(formattedDueDate)}</Text>
          </View>
        </View>

        <View style={styles.sections}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t(L.from)}</Text>
            <Text style={styles.sectionLine}>
              {t(invoice.User?.companyName)}
            </Text>
            <Text style={styles.sectionLine}>{invoice.User?.companyEmail}</Text>
            <Text style={styles.sectionLine}>
              {t(invoice.User?.companyAddress)}
            </Text>
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t(L.to)}</Text>
            <Text style={styles.sectionLine}>{t(invoice.client?.name)}</Text>
            <Text style={styles.sectionLine}>
              {invoice.client?.contactPersons?.[0]?.email}
            </Text>
            {invoice.client?.addresses?.[0] ? (
              <Text style={styles.sectionLine}>
                {t(
                  [
                    invoice.client.addresses[0].street,
                    [invoice.client.addresses[0].city, invoice.client.addresses[0].state]
                      .filter(Boolean)
                      .join(isAr ? "، " : ", "),
                    [invoice.client.addresses[0].country, invoice.client.addresses[0].zipCode]
                      .filter(Boolean)
                      .join(" "),
                  ]
                    .filter(Boolean)
                    .join(isAr ? "، " : ", ")
                )}
              </Text>
            ) : null}
          </View>
        </View>

        <View>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.colDesc]}>{t(L.description)}</Text>
            <Text style={[styles.th, styles.colQty]}>{t(L.qty)}</Text>
            <Text style={[styles.th, styles.colRate]}>{t(L.rate)}</Text>
            <Text style={[styles.th, styles.colAmount]}>{t(L.amount)}</Text>
          </View>
          {items.map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={[styles.sectionLine, styles.colDesc]}>
                {t(item.description)}
              </Text>
              <Text style={[styles.sectionLine, styles.colQty]}>
                {item.quantity}
              </Text>
              <Text style={[styles.sectionLine, styles.colRate]}>
                {formatCurrency({
                  amount: item.rate,
                  currency: invoice.currency as Currency,
                  locale: language,
                })}
              </Text>
              <Text style={[styles.sectionLine, styles.colAmount]}>
                {formatCurrency({
                  amount: item.quantity * item.rate,
                  currency: invoice.currency as Currency,
                  locale: language,
                })}
              </Text>
            </View>
          ))}
          <View style={styles.totalsBlock}>
            <View style={styles.totalsInner}>
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>{t(L.subtotal)}</Text>
                <Text style={styles.totalValue}>
                  {formatCurrency({
                    amount: totals.subtotal,
                    currency: invoice.currency as Currency,
                    locale: language,
                  })}
                </Text>
              </View>
              {totals.discountAmount > 0 ? (
                <View style={styles.totalLine}>
                  <Text style={styles.totalLabel}>
                    {t(L.discount)}
                    {invoice.discountType === "PERCENTAGE"
                      ? ` (${discountValue}%)`
                      : ""}
                  </Text>
                  <Text style={styles.totalValue}>
                    -
                    {formatCurrency({
                      amount: totals.discountAmount,
                      currency: invoice.currency as Currency,
                      locale: language,
                    })}
                  </Text>
                </View>
              ) : null}
              {totals.taxAmount > 0 ? (
                <View style={styles.totalLine}>
                  <Text style={styles.totalLabel}>
                    {t(taxLineLabel)}
                    {taxRate > 0 ? ` (${taxRate}%)` : ""}
                  </Text>
                  <Text style={styles.totalValue}>
                    {formatCurrency({
                      amount: totals.taxAmount,
                      currency: invoice.currency as Currency,
                      locale: language,
                    })}
                  </Text>
                </View>
              ) : null}
              <View style={styles.totalRow}>
                <Text style={styles.totalAmountLabel}>{t(L.total)}</Text>
                <Text style={styles.totalAmount}>
                  {formatCurrency({
                    amount: totals.total,
                    currency: invoice.currency as Currency,
                    locale: language,
                  })}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.paymentBlock}>
          {invoice.User ? (
            <View style={[styles.section, styles.paymentSection]}>
              <Text style={styles.sectionTitle}>{t(L.payment)}</Text>
              {invoice.User.bankName ? (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>{t(L.bankName)}</Text>
                  <Text style={styles.paymentValue}>
                    {t(invoice.User.bankName)}
                  </Text>
                </View>
              ) : null}
              {invoice.User.bankAccountName ? (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>{t(L.accountName)}</Text>
                  <Text style={styles.paymentValue}>
                    {t(invoice.User.bankAccountName)}
                  </Text>
                </View>
              ) : null}
              {invoice.User.bankAccountNumber ? (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>{t(L.accountNo)}</Text>
                  <Text style={styles.paymentValue}>
                    {invoice.User.bankAccountNumber}
                  </Text>
                </View>
              ) : null}
              {invoice.User.bankSwiftCode ? (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>{t(L.swift)}</Text>
                  <Text style={styles.paymentValue}>
                    {invoice.User.bankSwiftCode}
                  </Text>
                </View>
              ) : null}
              {invoice.User.bankIBAN ? (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>{t(L.iban)}</Text>
                  <Text style={styles.paymentValue}>
                    {invoice.User.bankIBAN}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
          {showStamp ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf Image has no alt
            <Image style={styles.stamp} src={invoice.User!.stampsUrl!} />
          ) : null}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {t(L.footer)} · {new Date().getFullYear()}
          </Text>
          <Text style={styles.footerText}>wemaad.net</Text>
        </View>
      </Page>
    </Document>
  );
}
