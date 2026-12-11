import React from "react";
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";

import type { InvoicePdfModel } from "@/components/pdf/buildInvoicePdfModel";

function createStyles(isAr: boolean, accentColor: string) {
  const row = isAr ? ("row-reverse" as const) : ("row" as const);
  const alignStart = isAr ? ("flex-end" as const) : ("flex-start" as const);
  const alignEnd = isAr ? ("flex-start" as const) : ("flex-end" as const);
  const textAlign = isAr ? ("right" as const) : ("left" as const);
  const textAlignEnd = isAr ? ("left" as const) : ("right" as const);

  return StyleSheet.create({
    page: {
      paddingTop: 48,
      paddingBottom: 48,
      paddingHorizontal: 48,
      fontFamily: isAr ? "NotoNaskhArabic" : "Helvetica",
      fontSize: 10,
      color: "#171717",
      backgroundColor: "#FFFFFF",
    },
    topRule: {
      height: 2,
      backgroundColor: accentColor,
      marginHorizontal: -48,
      marginTop: -48,
      marginBottom: 28,
    },
    top: {
      flexDirection: row,
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 36,
    },
    brand: {
      fontSize: 18,
      letterSpacing: isAr ? 0 : -0.5,
      textAlign,
    },
    invoiceWord: {
      fontSize: 11,
      letterSpacing: isAr ? 0 : 4,
      textTransform: isAr ? "none" : "uppercase",
      color: "#737373",
      textAlign: textAlignEnd,
      marginBottom: 8,
    },
    number: {
      fontSize: 22,
      letterSpacing: isAr ? 0 : -0.5,
      textAlign: textAlignEnd,
    },
    hairline: {
      height: 1,
      backgroundColor: accentColor,
      marginBottom: 28,
    },
    twoCol: {
      flexDirection: row,
      justifyContent: "space-between",
      marginBottom: 32,
      gap: 24,
    },
    col: { flex: 1 },
    label: {
      fontSize: 8,
      letterSpacing: isAr ? 0 : 2,
      textTransform: isAr ? "none" : "uppercase",
      color: "#A3A3A3",
      marginBottom: 8,
      textAlign,
    },
    line: { fontSize: 10, marginBottom: 3, textAlign, lineHeight: 1.4 },
    metaLine: {
      flexDirection: row,
      justifyContent: "space-between",
      marginBottom: 6,
    },
    metaKey: { fontSize: 9, color: "#737373", textAlign },
    metaVal: { fontSize: 10, textAlign: textAlignEnd },
    tableHeader: {
      flexDirection: row,
      borderBottomWidth: 1,
      borderColor: "#171717",
      paddingBottom: 8,
      marginBottom: 4,
    },
    th: {
      fontSize: 8,
      letterSpacing: isAr ? 0 : 1.5,
      textTransform: isAr ? "none" : "uppercase",
      color: "#737373",
    },
    tableRow: {
      flexDirection: row,
      paddingVertical: 10,
      borderBottomWidth: 0.5,
      borderColor: "#E5E5E5",
    },
    colDesc: { flex: 1.6, textAlign },
    colQty: { width: 44, textAlign: textAlignEnd },
    colRate: { width: 78, textAlign: textAlignEnd },
    colAmount: { width: 78, textAlign: textAlignEnd },
    cell: { fontSize: 10 },
    totals: { marginTop: 20, alignItems: alignEnd },
    totalsInner: { width: 210 },
    totalRow: {
      flexDirection: row,
      justifyContent: "space-between",
      marginBottom: 6,
    },
    totalKey: { fontSize: 9, color: "#737373", textAlign },
    totalVal: { fontSize: 10, textAlign: textAlignEnd },
    grand: {
      flexDirection: row,
      justifyContent: "space-between",
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderColor: "#171717",
    },
    grandKey: {
      fontSize: 11,
      letterSpacing: isAr ? 0 : 2,
      textTransform: isAr ? "none" : "uppercase",
      textAlign,
    },
    grandVal: { fontSize: 14, textAlign: textAlignEnd },
    payment: { marginTop: 40 },
    paymentRow: {
      flexDirection: row,
      justifyContent: "space-between",
      marginBottom: 4,
      maxWidth: 320,
    },
    logo: {
      maxWidth: 120,
      maxHeight: 36,
      objectFit: "contain",
      alignSelf: alignStart,
    },
    stamp: {
      width: 88,
      height: 88,
      objectFit: "contain",
      marginTop: 16,
      alignSelf: alignStart,
    },
    footer: {
      position: "absolute",
      bottom: 36,
      left: 48,
      right: 48,
      flexDirection: row,
      justifyContent: "space-between",
      borderTopWidth: 0.5,
      borderColor: "#E5E5E5",
      paddingTop: 10,
    },
    footerText: { fontSize: 8, color: "#A3A3A3", textAlign },
    status: {
      marginTop: 8,
      fontSize: 9,
      letterSpacing: isAr ? 0 : 2,
      textTransform: isAr ? "none" : "uppercase",
      color: "#737373",
      textAlign: textAlignEnd,
    },
  });
}

function formatClientAddress(
  address: NonNullable<
    NonNullable<InvoicePdfModel["invoice"]["client"]>["addresses"]
  >[number],
  isAr: boolean
): string {
  return [
    address.street,
    [address.city, address.state].filter(Boolean).join(isAr ? "، " : ", "),
    [address.country, address.zipCode].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(isAr ? "، " : ", ");
}

export function MinimalInvoicePDF({ model }: { model: InvoicePdfModel }) {
  const {
    invoice,
    isAr,
    L,
    t,
    items,
    totals,
    taxRate,
    discountValue,
    taxLineLabel,
    invoiceDate,
    formattedDueDate,
    statusLabel,
    brandName,
    showLogo,
    showStamp,
    accentColor,
    money,
  } = model;
  const styles = createStyles(isAr, accentColor);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.topRule} />
        <View style={styles.top}>
          <View>
            {showLogo ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf Image has no alt
              <Image style={styles.logo} src={invoice.User!.companyLogoUrl!} />
            ) : (
              <Text style={styles.brand}>{t(brandName)}</Text>
            )}
          </View>
          <View>
            <Text style={styles.invoiceWord}>{t(L.invoice)}</Text>
            <Text style={styles.number}>#{invoice.invoiceNumber}</Text>
            <Text style={styles.status}>{t(statusLabel)}</Text>
          </View>
        </View>

        <View style={styles.hairline} />

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>{t(L.from)}</Text>
            <Text style={styles.line}>{t(invoice.User?.companyName)}</Text>
            <Text style={styles.line}>{invoice.User?.companyEmail}</Text>
            <Text style={styles.line}>{t(invoice.User?.companyAddress)}</Text>
            {invoice.User?.companyTaxId ? (
              <Text style={styles.line}>
                {t(L.taxId)} · {t(invoice.User.companyTaxId)}
              </Text>
            ) : null}
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>{t(L.to)}</Text>
            <Text style={styles.line}>{t(invoice.client?.name)}</Text>
            <Text style={styles.line}>
              {invoice.client?.contactPersons?.[0]?.email}
            </Text>
            {invoice.client?.addresses?.[0] ? (
              <Text style={styles.line}>
                {t(formatClientAddress(invoice.client.addresses[0], isAr))}
              </Text>
            ) : null}
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>{t(L.invoiceDate)}</Text>
            <View style={styles.metaLine}>
              <Text style={styles.metaKey}>{t(L.invoiceDate)}</Text>
              <Text style={styles.metaVal}>{t(invoiceDate)}</Text>
            </View>
            <View style={styles.metaLine}>
              <Text style={styles.metaKey}>{t(L.dueDate)}</Text>
              <Text style={styles.metaVal}>{t(formattedDueDate)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.tableHeader}>
          <Text style={[styles.th, styles.colDesc]}>{t(L.description)}</Text>
          <Text style={[styles.th, styles.colQty]}>{t(L.qty)}</Text>
          <Text style={[styles.th, styles.colRate]}>{t(L.rate)}</Text>
          <Text style={[styles.th, styles.colAmount]}>{t(L.amount)}</Text>
        </View>
        {items.map((item, index) => (
          <View key={index} style={styles.tableRow}>
            <Text style={[styles.cell, styles.colDesc]}>{t(item.description)}</Text>
            <Text style={[styles.cell, styles.colQty]}>{item.quantity}</Text>
            <Text style={[styles.cell, styles.colRate]}>{money(item.rate)}</Text>
            <Text style={[styles.cell, styles.colAmount]}>
              {money(item.quantity * item.rate)}
            </Text>
          </View>
        ))}

        <View style={styles.totals}>
          <View style={styles.totalsInner}>
            <View style={styles.totalRow}>
              <Text style={styles.totalKey}>{t(L.subtotal)}</Text>
              <Text style={styles.totalVal}>{money(totals.subtotal)}</Text>
            </View>
            {totals.discountAmount > 0 ? (
              <View style={styles.totalRow}>
                <Text style={styles.totalKey}>
                  {t(L.discount)}
                  {invoice.discountType === "PERCENTAGE"
                    ? ` (${discountValue}%)`
                    : ""}
                </Text>
                <Text style={styles.totalVal}>
                  -{money(totals.discountAmount)}
                </Text>
              </View>
            ) : null}
            {totals.taxAmount > 0 ? (
              <View style={styles.totalRow}>
                <Text style={styles.totalKey}>
                  {t(taxLineLabel)}
                  {taxRate > 0 ? ` (${taxRate}%)` : ""}
                </Text>
                <Text style={styles.totalVal}>{money(totals.taxAmount)}</Text>
              </View>
            ) : null}
            <View style={styles.grand}>
              <Text style={styles.grandKey}>{t(L.total)}</Text>
              <Text style={styles.grandVal}>{money(totals.total)}</Text>
            </View>
          </View>
        </View>

        {invoice.User ? (
          <View style={styles.payment}>
            <Text style={styles.label}>{t(L.payment)}</Text>
            {invoice.User.bankName ? (
              <View style={styles.paymentRow}>
                <Text style={styles.totalKey}>{t(L.bankName)}</Text>
                <Text style={styles.totalVal}>{t(invoice.User.bankName)}</Text>
              </View>
            ) : null}
            {invoice.User.bankAccountName ? (
              <View style={styles.paymentRow}>
                <Text style={styles.totalKey}>{t(L.accountName)}</Text>
                <Text style={styles.totalVal}>
                  {t(invoice.User.bankAccountName)}
                </Text>
              </View>
            ) : null}
            {invoice.User.bankAccountNumber ? (
              <View style={styles.paymentRow}>
                <Text style={styles.totalKey}>{t(L.accountNo)}</Text>
                <Text style={styles.totalVal}>
                  {invoice.User.bankAccountNumber}
                </Text>
              </View>
            ) : null}
            {invoice.User.bankSwiftCode ? (
              <View style={styles.paymentRow}>
                <Text style={styles.totalKey}>{t(L.swift)}</Text>
                <Text style={styles.totalVal}>{invoice.User.bankSwiftCode}</Text>
              </View>
            ) : null}
            {invoice.User.bankIBAN ? (
              <View style={styles.paymentRow}>
                <Text style={styles.totalKey}>{t(L.iban)}</Text>
                <Text style={styles.totalVal}>{invoice.User.bankIBAN}</Text>
              </View>
            ) : null}
            {showStamp ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf Image has no alt
              <Image style={styles.stamp} src={invoice.User.stampsUrl!} />
            ) : null}
          </View>
        ) : null}

        {invoice.invoiceNote ? (
          <View style={{ marginTop: 28 }}>
            <Text style={styles.label}>{t(L.note)}</Text>
            <Text style={styles.line}>{t(invoice.invoiceNote)}</Text>
          </View>
        ) : null}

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
