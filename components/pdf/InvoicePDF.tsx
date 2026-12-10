import path from "path";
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
import { calculateInvoiceTotal, parseInvoiceItems } from "@/lib/invoiceItems";
import { maybeShape } from "@/lib/pdfArabic";
import type { Locale } from "@/i18n/config";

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

const LABELS = {
  en: {
    invoice: "INVOICE",
    statusPaid: "PAID",
    statusPending: "PENDING",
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
    invoiceNumber: "رقم الفاتورة",
    taxId: "الرقم الضريبي",
    invoiceDate: "التاريخ",
    dueDate: "الاستحقاق",
    from: "من",
    to: "فاتورة إلى",
    description: "الوصف",
    qty: "الكمية",
    rate: "السعر",
    amount: "المبلغ",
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

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#0C0F16",
    backgroundColor: "#FBF8F2",
  },
  pageAr: {
    fontFamily: "NotoNaskhArabic",
  },
  topRule: {
    height: 2,
    backgroundColor: "#1BD8EB",
    marginBottom: 20,
  },
  header: {
    flexDirection: "row",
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
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  brandSub: {
    fontSize: 8,
    letterSpacing: 1.5,
    marginTop: 2,
    opacity: 0.7,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 22,
    letterSpacing: 1,
  },
  statusBadge: {
    marginTop: 8,
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderWidth: 1.5,
    alignSelf: "flex-start",
    fontSize: 9,
    letterSpacing: 1.5,
  },
  statusPaid: {
    borderColor: "#2F6B4F",
    color: "#2F6B4F",
  },
  statusPending: {
    borderColor: "#B8841A",
    color: "#B8841A",
  },
  metaRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  metaLabel: {
    width: 90,
    color: "#5C5A55",
    fontSize: 9,
  },
  metaValue: {
    fontSize: 10,
  },
  sections: {
    flexDirection: "row",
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
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 8,
    color: "#5C5A55",
  },
  sectionLine: {
    fontSize: 10,
    marginBottom: 3,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: "#0C0F16",
    paddingBottom: 6,
    marginBottom: 4,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderColor: "#D6CFC2",
    paddingVertical: 7,
  },
  colDesc: { flex: 1.4 },
  colQty: { width: 40, textAlign: "right" },
  colRate: { width: 70, textAlign: "right" },
  colAmount: { width: 70, textAlign: "right" },
  th: {
    fontSize: 8,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "#5C5A55",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: "#0C0F16",
  },
  totalLabel: {
    fontSize: 10,
    marginRight: 16,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  totalAmount: {
    fontSize: 11,
    fontWeight: 700,
    width: 90,
    textAlign: "right",
  },
  paymentRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  paymentLabel: {
    width: 90,
    color: "#5C5A55",
    fontSize: 9,
  },
  paymentValue: {
    flex: 1,
    fontSize: 10,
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
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footerText: {
    fontSize: 8,
    color: "#8A857A",
  },
  logo: {
    maxWidth: 160,
    maxHeight: 48,
    objectFit: "contain",
  },
});

export function InvoicePDF({ invoice }: { invoice: InvoiceWithRelations }) {
  const language = (invoice.language === "ar" ? "ar" : "en") as Locale;
  const isAr = language === "ar";
  const L = LABELS[language];
  const s = (text: string | null | undefined) =>
    maybeShape(text ?? "", language);

  const invoiceDate = new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-US", {
    dateStyle: "long",
  }).format(new Date(invoice.date));

  const due = new Date(invoice.date);
  due.setDate(due.getDate() + (invoice.dueDate || 30));
  const formattedDueDate = new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-US", {
    dateStyle: "long",
  }).format(due);

  const brandName =
    invoice.User?.companyName || (isAr ? "وي ماد" : "WeMaAd");

  return (
    <Document>
      <Page
        size="A4"
        style={[styles.page, isAr ? styles.pageAr : {}]}
      >
        <View style={styles.topRule} />

        <View style={styles.header}>
          <View>
            {invoice.User?.companyLogoUrl ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf Image has no alt
              <Image style={styles.logo} src={invoice.User.companyLogoUrl} />
            ) : (
              <View style={styles.brandBox}>
                <Text style={styles.brandText}>{s(brandName)}</Text>
                <Text style={styles.brandSub}>{s(L.invoice)}</Text>
              </View>
            )}
          </View>
          <View style={{ alignItems: isAr ? "flex-start" : "flex-end" }}>
            <Text style={styles.title}>{s(L.invoice)}</Text>
            <View
              style={[
                styles.statusBadge,
                invoice.status === "PAID"
                  ? styles.statusPaid
                  : styles.statusPending,
              ]}
            >
              <Text>
                {s(
                  invoice.status === "PAID" ? L.statusPaid : L.statusPending
                )}
              </Text>
            </View>
          </View>
        </View>

        <View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>{s(L.invoiceNumber)}</Text>
            <Text style={styles.metaValue}>#{invoice.invoiceNumber}</Text>
          </View>
          {invoice.User?.companyTaxId ? (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>{s(L.taxId)}</Text>
              <Text style={styles.metaValue}>{s(invoice.User.companyTaxId)}</Text>
            </View>
          ) : null}
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>{s(L.invoiceDate)}</Text>
            <Text style={styles.metaValue}>{s(invoiceDate)}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>{s(L.dueDate)}</Text>
            <Text style={styles.metaValue}>{s(formattedDueDate)}</Text>
          </View>
        </View>

        <View style={styles.sections}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{s(L.from)}</Text>
            <Text style={styles.sectionLine}>{s(invoice.User?.companyName)}</Text>
            <Text style={styles.sectionLine}>{invoice.User?.companyEmail}</Text>
            <Text style={styles.sectionLine}>{s(invoice.User?.companyAddress)}</Text>
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{s(L.to)}</Text>
            <Text style={styles.sectionLine}>{s(invoice.client?.name)}</Text>
            <Text style={styles.sectionLine}>
              {invoice.client?.contactPersons?.[0]?.email}
            </Text>
            {invoice.client?.addresses?.[0] ? (
              <Text style={styles.sectionLine}>
                {s(
                  [
                    invoice.client.addresses[0].street,
                    `${invoice.client.addresses[0].city || ""}, ${
                      invoice.client.addresses[0].state || ""
                    }`,
                    `${invoice.client.addresses[0].country || ""} ${
                      invoice.client.addresses[0].zipCode || ""
                    }`,
                  ]
                    .filter(Boolean)
                    .join(", ")
                )}
              </Text>
            ) : null}
          </View>
        </View>

        <View>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.colDesc]}>{s(L.description)}</Text>
            <Text style={[styles.th, styles.colQty]}>{s(L.qty)}</Text>
            <Text style={[styles.th, styles.colRate]}>{s(L.rate)}</Text>
            <Text style={[styles.th, styles.colAmount]}>{s(L.amount)}</Text>
          </View>
          {parseInvoiceItems(invoice.items).map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={[styles.sectionLine, styles.colDesc]}>
                {s(item.description)}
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
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{s(L.total)}</Text>
            <Text style={styles.totalAmount}>
              {formatCurrency({
                amount: calculateInvoiceTotal(parseInvoiceItems(invoice.items)),
                currency: invoice.currency as Currency,
                locale: language,
              })}
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            marginTop: 22,
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          {invoice.User ? (
            <View style={[styles.section, { flex: 1, marginRight: 16 }]}>
              <Text style={styles.sectionTitle}>{s(L.payment)}</Text>
              {invoice.User.bankName ? (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>{s(L.bankName)}</Text>
                  <Text style={styles.paymentValue}>{s(invoice.User.bankName)}</Text>
                </View>
              ) : null}
              {invoice.User.bankAccountName ? (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>{s(L.accountName)}</Text>
                  <Text style={styles.paymentValue}>
                    {s(invoice.User.bankAccountName)}
                  </Text>
                </View>
              ) : null}
              {invoice.User.bankAccountNumber ? (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>{s(L.accountNo)}</Text>
                  <Text style={styles.paymentValue}>
                    {invoice.User.bankAccountNumber}
                  </Text>
                </View>
              ) : null}
              {invoice.User.bankSwiftCode ? (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>{s(L.swift)}</Text>
                  <Text style={styles.paymentValue}>
                    {invoice.User.bankSwiftCode}
                  </Text>
                </View>
              ) : null}
              {invoice.User.bankIBAN ? (
                <View style={styles.paymentRow}>
                  <Text style={styles.paymentLabel}>{s(L.iban)}</Text>
                  <Text style={styles.paymentValue}>{invoice.User.bankIBAN}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
          {invoice.User?.stampsUrl ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf Image has no alt
            <Image style={styles.stamp} src={invoice.User.stampsUrl} />
          ) : null}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {s(L.footer)} · {new Date().getFullYear()}
          </Text>
          <Text style={styles.footerText}>wemaad.net</Text>
        </View>
      </Page>
    </Document>
  );
}
