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
      padding: 40,
      fontFamily: isAr ? "NotoNaskhArabic" : "Helvetica",
      fontSize: 10,
      color: "#111827",
      backgroundColor: "#FFFFFF",
    },
    topRule: {
      height: 3,
      backgroundColor: accentColor,
      marginHorizontal: -40,
      marginTop: -40,
      marginBottom: 0,
    },
    headerBar: {
      backgroundColor: "#0F172A",
      paddingVertical: 18,
      paddingHorizontal: 20,
      marginHorizontal: -40,
      marginBottom: 28,
      flexDirection: row,
      justifyContent: "space-between",
      alignItems: "center",
    },
    headerBrand: {
      color: "#F8FAFC",
      fontSize: 14,
      letterSpacing: isAr ? 0 : 1.5,
      textTransform: isAr ? "none" : "uppercase",
      textAlign,
    },
    headerTitle: {
      color: accentColor,
      fontSize: 11,
      letterSpacing: isAr ? 0 : 2,
      textTransform: isAr ? "none" : "uppercase",
      textAlign: textAlignEnd,
    },
    metaGrid: {
      flexDirection: row,
      justifyContent: "space-between",
      marginBottom: 22,
      gap: 16,
    },
    metaCard: {
      flex: 1,
      backgroundColor: "#F8FAFC",
      borderWidth: 1,
      borderColor: "#E2E8F0",
      padding: 12,
    },
    metaLabel: {
      fontSize: 8,
      color: "#64748B",
      letterSpacing: isAr ? 0 : 1,
      textTransform: isAr ? "none" : "uppercase",
      marginBottom: 4,
      textAlign,
    },
    metaValue: { fontSize: 11, textAlign },
    parties: {
      flexDirection: row,
      gap: 20,
      marginBottom: 24,
    },
    party: { flex: 1 },
    partyTitle: {
      fontSize: 8,
      color: "#64748B",
      letterSpacing: isAr ? 0 : 1.2,
      textTransform: isAr ? "none" : "uppercase",
      marginBottom: 6,
      textAlign,
    },
    partyLine: { fontSize: 10, marginBottom: 3, textAlign },
    status: {
      alignSelf: alignEnd,
      paddingVertical: 4,
      paddingHorizontal: 10,
      backgroundColor: "#EEF2FF",
      color: "#3730A3",
      fontSize: 9,
      letterSpacing: isAr ? 0 : 1,
      marginBottom: 16,
    },
    statusPaid: { backgroundColor: "#ECFDF5", color: "#047857" },
    statusPending: { backgroundColor: "#FFFBEB", color: "#B45309" },
    statusOverdue: { backgroundColor: "#FEF2F2", color: "#B91C1C" },
    tableHeader: {
      flexDirection: row,
      backgroundColor: "#0F172A",
      paddingVertical: 8,
      paddingHorizontal: 10,
    },
    th: {
      color: "#F8FAFC",
      fontSize: 8,
      letterSpacing: isAr ? 0 : 1,
      textTransform: isAr ? "none" : "uppercase",
    },
    tableRow: {
      flexDirection: row,
      paddingVertical: 9,
      paddingHorizontal: 10,
      borderBottomWidth: 1,
      borderColor: "#E2E8F0",
    },
    rowAlt: { backgroundColor: "#F8FAFC" },
    colDesc: { flex: 1.5, textAlign },
    colQty: { width: 48, textAlign: textAlignEnd },
    colRate: { width: 80, textAlign: textAlignEnd },
    colAmount: { width: 80, textAlign: textAlignEnd },
    cell: { fontSize: 10 },
    totalsWrap: { marginTop: 14, alignItems: alignEnd },
    totalsBox: {
      width: 230,
      backgroundColor: "#F8FAFC",
      borderWidth: 1,
      borderColor: "#E2E8F0",
      padding: 12,
    },
    totalLine: {
      flexDirection: row,
      justifyContent: "space-between",
      marginBottom: 5,
    },
    totalLabel: { fontSize: 9, color: "#64748B", textAlign },
    totalValue: { fontSize: 10, textAlign: textAlignEnd },
    grandRow: {
      flexDirection: row,
      justifyContent: "space-between",
      marginTop: 6,
      paddingTop: 8,
      borderTopWidth: 1,
      borderColor: "#0F172A",
    },
    grandLabel: { fontSize: 11, fontWeight: 700, textAlign },
    grandValue: { fontSize: 12, fontWeight: 700, textAlign: textAlignEnd },
    payment: {
      marginTop: 28,
      borderTopWidth: 1,
      borderColor: "#E2E8F0",
      paddingTop: 14,
    },
    paymentTitle: {
      fontSize: 8,
      letterSpacing: isAr ? 0 : 1.2,
      textTransform: isAr ? "none" : "uppercase",
      color: "#64748B",
      marginBottom: 8,
      textAlign,
    },
    paymentRow: { flexDirection: row, marginBottom: 3 },
    paymentLabel: { width: 100, fontSize: 9, color: "#64748B", textAlign },
    paymentValue: { flex: 1, fontSize: 10, textAlign },
    logo: {
      maxWidth: 140,
      maxHeight: 40,
      objectFit: "contain",
      alignSelf: alignStart,
    },
    stamp: { width: 96, height: 96, objectFit: "contain", marginTop: 12 },
    footer: {
      position: "absolute",
      bottom: 28,
      left: 40,
      right: 40,
      flexDirection: row,
      justifyContent: "space-between",
    },
    footerText: { fontSize: 8, color: "#94A3B8", textAlign },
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

export function ModernInvoicePDF({ model }: { model: InvoicePdfModel }) {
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
    displayStatus,
    statusLabel,
    brandName,
    showLogo,
    showStamp,
    accentColor,
    money,
  } = model;
  const styles = createStyles(isAr, accentColor);
  const statusStyle =
    displayStatus === "PAID"
      ? styles.statusPaid
      : displayStatus === "OVERDUE"
        ? styles.statusOverdue
        : styles.statusPending;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.topRule} />
        <View style={styles.headerBar}>
          <View>
            {showLogo ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf Image has no alt
              <Image style={styles.logo} src={invoice.User!.companyLogoUrl!} />
            ) : (
              <Text style={styles.headerBrand}>{t(brandName)}</Text>
            )}
          </View>
          <Text style={styles.headerTitle}>{t(L.invoice)}</Text>
        </View>

        <View style={[styles.status, statusStyle]}>
          <Text>{t(statusLabel)}</Text>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaCard}>
            <Text style={styles.metaLabel}>{t(L.invoiceNumber)}</Text>
            <Text style={styles.metaValue}>#{invoice.invoiceNumber}</Text>
          </View>
          <View style={styles.metaCard}>
            <Text style={styles.metaLabel}>{t(L.invoiceDate)}</Text>
            <Text style={styles.metaValue}>{t(invoiceDate)}</Text>
          </View>
          <View style={styles.metaCard}>
            <Text style={styles.metaLabel}>{t(L.dueDate)}</Text>
            <Text style={styles.metaValue}>{t(formattedDueDate)}</Text>
          </View>
        </View>

        <View style={styles.parties}>
          <View style={styles.party}>
            <Text style={styles.partyTitle}>{t(L.from)}</Text>
            <Text style={styles.partyLine}>{t(invoice.User?.companyName)}</Text>
            <Text style={styles.partyLine}>{invoice.User?.companyEmail}</Text>
            <Text style={styles.partyLine}>{t(invoice.User?.companyAddress)}</Text>
            {invoice.User?.companyTaxId ? (
              <Text style={styles.partyLine}>
                {t(L.taxId)}: {t(invoice.User.companyTaxId)}
              </Text>
            ) : null}
          </View>
          <View style={styles.party}>
            <Text style={styles.partyTitle}>{t(L.to)}</Text>
            <Text style={styles.partyLine}>{t(invoice.client?.name)}</Text>
            <Text style={styles.partyLine}>
              {invoice.client?.contactPersons?.[0]?.email}
            </Text>
            {invoice.client?.addresses?.[0] ? (
              <Text style={styles.partyLine}>
                {t(formatClientAddress(invoice.client.addresses[0], isAr))}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.tableHeader}>
          <Text style={[styles.th, styles.colDesc]}>{t(L.description)}</Text>
          <Text style={[styles.th, styles.colQty]}>{t(L.qty)}</Text>
          <Text style={[styles.th, styles.colRate]}>{t(L.rate)}</Text>
          <Text style={[styles.th, styles.colAmount]}>{t(L.amount)}</Text>
        </View>
        {items.map((item, index) => (
          <View
            key={index}
            style={index % 2 === 1 ? [styles.tableRow, styles.rowAlt] : styles.tableRow}
          >
            <Text style={[styles.cell, styles.colDesc]}>{t(item.description)}</Text>
            <Text style={[styles.cell, styles.colQty]}>{item.quantity}</Text>
            <Text style={[styles.cell, styles.colRate]}>{money(item.rate)}</Text>
            <Text style={[styles.cell, styles.colAmount]}>
              {money(item.quantity * item.rate)}
            </Text>
          </View>
        ))}

        <View style={styles.totalsWrap}>
          <View style={styles.totalsBox}>
            <View style={styles.totalLine}>
              <Text style={styles.totalLabel}>{t(L.subtotal)}</Text>
              <Text style={styles.totalValue}>{money(totals.subtotal)}</Text>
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
                  -{money(totals.discountAmount)}
                </Text>
              </View>
            ) : null}
            {totals.taxAmount > 0 ? (
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>
                  {t(taxLineLabel)}
                  {taxRate > 0 ? ` (${taxRate}%)` : ""}
                </Text>
                <Text style={styles.totalValue}>{money(totals.taxAmount)}</Text>
              </View>
            ) : null}
            <View style={styles.grandRow}>
              <Text style={styles.grandLabel}>{t(L.total)}</Text>
              <Text style={styles.grandValue}>{money(totals.total)}</Text>
            </View>
          </View>
        </View>

        {invoice.User ? (
          <View style={styles.payment}>
            <Text style={styles.paymentTitle}>{t(L.payment)}</Text>
            {invoice.User.bankName ? (
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabel}>{t(L.bankName)}</Text>
                <Text style={styles.paymentValue}>{t(invoice.User.bankName)}</Text>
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
                <Text style={styles.paymentValue}>{invoice.User.bankIBAN}</Text>
              </View>
            ) : null}
            {showStamp ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf Image has no alt
              <Image style={styles.stamp} src={invoice.User.stampsUrl!} />
            ) : null}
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
