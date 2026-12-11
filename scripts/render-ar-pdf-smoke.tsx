import path from "path";
import fs from "fs";
import React from "react";
import { Font, renderToBuffer, Document, Page, Text, View } from "@react-pdf/renderer";
import bidiFactory from "bidi-js";
import { prepareArabicForPdf } from "../lib/pdfArabic";
import { InvoicePDF } from "../components/pdf/InvoicePDF";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ArabicReshaper = require("arabic-persian-reshaper") as {
  ArabicShaper: { convertArabic: (text: string) => string };
};
const bidi = bidiFactory();

/** The old broken pipeline (reshape + bidi) — kept only for before/after smoke. */
function brokenPrepare(text: string): string {
  const reshaped = text.replace(
    /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+/g,
    (run) => ArabicReshaper.ArabicShaper.convertArabic(run)
  );
  const levels = bidi.getEmbeddingLevels(reshaped, "rtl");
  return bidi.getReorderedString(reshaped, levels);
}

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
Font.registerHyphenationCallback((word: string) => [word]);

const samples = [
  "فاتورة",
  "استوديو النيل",
  "هوية بصرية",
  "مدفوعة",
  "تفاصيل الدفع — البنك التجاري الدولي",
  "EGP 18,000.00 مع الضريبة",
];

const smoke = (
  <Document>
    <Page
      size="A4"
      style={{
        fontFamily: "NotoNaskhArabic",
        padding: 40,
        fontSize: 22,
        backgroundColor: "#FBF8F2",
      }}
    >
      <Text style={{ marginBottom: 12, fontSize: 12 }}>
        fixed (logical Unicode — fontkit GSUB + textkit bidi):
      </Text>
      {samples.map((s) => (
        <Text key={s} style={{ marginBottom: 10, textAlign: "right" }}>
          {prepareArabicForPdf(s)}
        </Text>
      ))}
      <View style={{ height: 24 }} />
      <Text style={{ marginBottom: 12, fontSize: 12 }}>
        old broken (reshape + bidi — double-processed):
      </Text>
      {samples.slice(0, 3).map((s) => (
        <Text key={`broken-${s}`} style={{ marginBottom: 10, textAlign: "right" }}>
          {brokenPrepare(s)}
        </Text>
      ))}
    </Page>
  </Document>
);

const arabicInvoice = {
  id: "pdf-ar-test",
  invoiceName: "فاتورة استشارة",
  total: 18000,
  status: "PAID" as const,
  date: new Date("2026-03-10"),
  dueDate: 14,
  fromName: "استوديو وي ماد",
  fromEmail: "billing@wemaad.net",
  fromAddress: "القاهرة، مصر",
  currency: "EGP",
  invoiceNumber: 59,
  invoiceNote: null,
  language: "ar",
  items: [
    { description: "هوية بصرية", quantity: 1, rate: 8000 },
    { description: "صفحة هبوط", quantity: 1, rate: 10000 },
  ],
  clientId: "c1",
  recurringInvoiceId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  userId: "u1",
  User: {
    plan: "PRO",
    companyName: "استوديو وي ماد",
    companyEmail: "billing@wemaad.net",
    companyAddress: "القاهرة، مصر",
    companyTaxId: "123-456",
    companyLogoUrl: null,
    brandAccentColor: null,
    stampsUrl: null,
    bankName: "البنك التجاري الدولي",
    bankAccountName: "استوديو وي ماد",
    bankAccountNumber: "100200300",
    bankSwiftCode: "CIBEEGCX",
    bankIBAN: "EG380010000000000000000000000",
    bankAddress: null,
  },
  client: {
    name: "استوديو النيل",
    contactPersons: [{ email: "omar@nilestudio.test" }],
    addresses: [
      {
        street: "ميدان التحرير",
        city: "القاهرة",
        state: null,
        country: "مصر",
        zipCode: "11511",
      },
    ],
  },
};

async function main() {
  const outDir = "/opt/cursor/artifacts/cairo-press";
  fs.mkdirSync(outDir, { recursive: true });

  const smokeBuf = Buffer.from(await renderToBuffer(smoke));
  fs.writeFileSync(path.join(outDir, "after-ar-pdf-smoke.pdf"), smokeBuf);
  console.log("smoke size", smokeBuf.length);

  const invoiceBuf = Buffer.from(
    await renderToBuffer(<InvoicePDF invoice={arabicInvoice as never} />)
  );
  fs.writeFileSync(path.join(outDir, "after-ar-pdf-fixed.pdf"), invoiceBuf);
  console.log("invoice size", invoiceBuf.length);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
