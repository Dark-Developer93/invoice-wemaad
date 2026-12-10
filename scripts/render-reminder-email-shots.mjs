import { mkdir, writeFile } from "fs/promises";
import { createElement } from "react";
import React from "react";
import { render } from "@react-email/render";
import { chromium } from "@playwright/test";
import path from "path";

globalThis.React = React;
const OUT = "/opt/cursor/artifacts/reminders";
await mkdir(OUT, { recursive: true });

const { default: ReminderInvoiceEmail } = await import(
  "../lib/email/templates/reminderInvoice.tsx"
);

async function renderOne(locale, props) {
  const html = await render(
    createElement(ReminderInvoiceEmail, { ...props, locale })
  );
  await writeFile(path.join(OUT, `reminder-email-${locale}.html`), html);
  return html;
}

const htmlEn = await renderOne("en", {
  clientName: "Omar Farouk",
  invoiceNumber: "102",
  invoiceDueDate: "June 20, 2026",
  invoiceAmount: "EGP 12,000.00",
  invoiceLink: "https://example.com/invoice/demo",
  claimPaidLink: "https://example.com/invoice/demo?claimToken=demo",
});
const htmlAr = await renderOne("ar", {
  clientName: "عمر فاروق",
  invoiceNumber: "103",
  invoiceDueDate: "٢٠ يونيو ٢٠٢٦",
  invoiceAmount: "١٢٬٠٠٠٫٠٠ ج.م.",
  invoiceLink: "https://example.com/invoice/demo",
  claimPaidLink: "https://example.com/invoice/demo?claimToken=demo",
});

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 720, height: 1100 } });
await page.setContent(htmlEn, { waitUntil: "networkidle" });
await page.screenshot({ path: path.join(OUT, "reminder-email-en.png"), fullPage: true });
await page.setContent(htmlAr, { waitUntil: "networkidle" });
await page.screenshot({ path: path.join(OUT, "reminder-email-ar.png"), fullPage: true });
await browser.close();
console.log("email screenshots ok");
