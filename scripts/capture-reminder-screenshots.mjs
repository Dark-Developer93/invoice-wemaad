import { createHmac, randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { chromium } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { render } from "@react-email/render";
import { createElement } from "react";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = process.env.OUT_DIR || "/opt/cursor/artifacts/reminders";
const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const AUTH_SECRET =
  process.env.AUTH_SECRET || "local-dev-auth-secret-at-least-32-chars-long!!";

function shareToken(invoiceId, ttlSeconds = 3600) {
  const expiresAtUnix = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = createHmac("sha256", AUTH_SECRET)
    .update(`${invoiceId}:${expiresAtUnix}`)
    .digest("hex");
  return `${expiresAtUnix}.${sig}`;
}

function claimToken(invoiceId, ttlSeconds = 3600) {
  const expiresAtUnix = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = createHmac("sha256", AUTH_SECRET)
    .update(`payment_claim:${invoiceId}:${expiresAtUnix}`)
    .digest("hex");
  return `${expiresAtUnix}.${sig}`;
}

async function seed() {
  const prisma = new PrismaClient();
  const email = "reminders-shot@example.test";
  await prisma.reminderLog.deleteMany({
    where: { user: { email } },
  }).catch(() => {});
  await prisma.session.deleteMany({ where: { user: { email } } });
  await prisma.invoice.deleteMany({ where: { User: { email } } });
  await prisma.client.deleteMany({ where: { User: { email } } });
  await prisma.user.deleteMany({ where: { email } });

  const user = await prisma.user.create({
    data: {
      email,
      firstName: "Nadia",
      lastName: "Hassan",
      address: "12 Kasr El Nil, Cairo",
      companyName: "WeMaAd Studio",
      companyEmail: "billing@wemaad.net",
      companyAddress: "Cairo, Egypt",
      plan: "PRO",
      isActive: true,
      emailVerified: new Date(),
      locale: "en",
      autoRemindersEnabled: true,
      autoReminderSteps: [-3, 0, 3, 7],
    },
  });

  const client = await prisma.client.create({
    data: {
      name: "Nile Studio",
      email: "omar@nilestudio.test",
      userId: user.id,
      addresses: {
        create: {
          type: "BILLING",
          street: "5 Tahrir Sq",
          city: "Cairo",
          country: "Egypt",
          zipCode: "11511",
          isDefault: true,
        },
      },
      contactPersons: {
        create: {
          firstName: "Omar",
          lastName: "Farouk",
          email: "omar@nilestudio.test",
          isPrimary: true,
        },
      },
    },
  });

  const claimed = await prisma.invoice.create({
    data: {
      invoiceName: "Brand package",
      total: 18000,
      status: "PENDING",
      date: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000),
      dueDate: 14,
      fromName: "WeMaAd Studio",
      fromEmail: "billing@wemaad.net",
      fromAddress: "Cairo, Egypt",
      currency: "EGP",
      invoiceNumber: 101,
      language: "en",
      items: [
        { description: "Brand identity", quantity: 1, rate: 8000 },
        { description: "Landing page", quantity: 1, rate: 10000 },
      ],
      userId: user.id,
      clientId: client.id,
      remindersPaused: true,
      clientPaymentClaimedAt: new Date(),
      clientPaymentClaimNote: "Paid via Instant transfer on Monday",
      lastReminderAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      lastReminderStep: 0,
    },
  });

  const shareInvoice = await prisma.invoice.create({
    data: {
      invoiceName: "Website refresh",
      total: 12000,
      status: "PENDING",
      date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      dueDate: 14,
      fromName: "WeMaAd Studio",
      fromEmail: "billing@wemaad.net",
      fromAddress: "Cairo, Egypt",
      currency: "EGP",
      invoiceNumber: 102,
      language: "en",
      items: [{ description: "Website refresh", quantity: 1, rate: 12000 }],
      userId: user.id,
      clientId: client.id,
    },
  });

  const shareInvoiceAr = await prisma.invoice.create({
    data: {
      invoiceName: "هوية بصرية",
      total: 9000,
      status: "PENDING",
      date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      dueDate: 14,
      fromName: "WeMaAd Studio",
      fromEmail: "billing@wemaad.net",
      fromAddress: "Cairo, Egypt",
      currency: "EGP",
      invoiceNumber: 103,
      language: "ar",
      items: [{ description: "تصميم هوية", quantity: 1, rate: 9000 }],
      userId: user.id,
      clientId: client.id,
    },
  });

  const sessionToken = randomBytes(32).toString("hex");
  await prisma.session.create({
    data: {
      sessionToken,
      userId: user.id,
      expires: new Date(Date.now() + SESSION_MAX_AGE_MS),
    },
  });

  await prisma.$disconnect();
  return {
    sessionToken,
    claimedId: claimed.id,
    shareId: shareInvoice.id,
    shareArId: shareInvoiceAr.id,
  };
}

async function shot(page, name) {
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log("wrote", file);
}

async function renderReminderEmailHtml() {
  const { default: ReminderInvoiceEmail } = await import(
    "../lib/email/templates/reminderInvoice.tsx"
  );
  const htmlEn = await render(
    createElement(ReminderInvoiceEmail, {
      clientName: "Omar Farouk",
      invoiceNumber: "102",
      invoiceDueDate: "June 20, 2026",
      invoiceAmount: "EGP 12,000.00",
      invoiceLink: "https://example.com/invoice/demo",
      claimPaidLink: "https://example.com/invoice/demo?claimToken=demo",
      locale: "en",
    })
  );
  const htmlAr = await render(
    createElement(ReminderInvoiceEmail, {
      clientName: "عمر فاروق",
      invoiceNumber: "103",
      invoiceDueDate: "٢٠ يونيو ٢٠٢٦",
      invoiceAmount: "١٢٬٠٠٠٫٠٠ ج.م.",
      invoiceLink: "https://example.com/invoice/demo",
      claimPaidLink: "https://example.com/invoice/demo?claimToken=demo",
      locale: "ar",
    })
  );
  await writeFile(path.join(OUT, "reminder-email-en.html"), htmlEn);
  await writeFile(path.join(OUT, "reminder-email-ar.html"), htmlAr);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const { sessionToken, claimedId, shareId, shareArId } = await seed();
  await renderReminderEmailHtml().catch((err) => {
    console.warn("email html render skipped:", err.message);
  });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "en-US",
  });
  await context.addCookies([
    {
      name: "authjs.session-token",
      value: sessionToken,
      domain: "localhost",
      path: "/",
      expires: Math.floor((Date.now() + SESSION_MAX_AGE_MS) / 1000),
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    },
    {
      name: "NEXT_LOCALE",
      value: "en",
      domain: "localhost",
      path: "/",
      expires: Math.floor((Date.now() + SESSION_MAX_AGE_MS) / 1000),
      httpOnly: false,
      secure: false,
      sameSite: "Lax",
    },
  ]);

  const page = await context.newPage();

  await page.goto(`${BASE}/dashboard/profile`, { waitUntil: "networkidle" });
  await page.getByText(/Automatic payment reminders/i).scrollIntoViewIfNeeded();
  await shot(page, "settings-reminders-en");

  await page.goto(`${BASE}/dashboard/invoices`, { waitUntil: "networkidle" });
  await shot(page, "invoices-claim-badge-en");

  // Open view dialog for claimed invoice
  const menuButtons = page.locator('button:has(svg)');
  // Click first row actions then View
  await page.locator("table tbody tr").filter({ hasText: "101" }).getByRole("button").click();
  await page.getByRole("menuitem", { name: /view invoice/i }).click();
  await page.waitForTimeout(800);
  await shot(page, "invoice-view-claim-badge-en");
  await page.keyboard.press("Escape");

  // Share page EN
  const token = shareToken(shareId);
  const cToken = claimToken(shareId);
  await page.goto(
    `${BASE}/invoice/${shareId}?token=${token}&claimToken=${encodeURIComponent(cToken)}`,
    { waitUntil: "networkidle" }
  );
  await shot(page, "share-already-paid-en");

  // AR locale
  await context.addCookies([
    {
      name: "NEXT_LOCALE",
      value: "ar",
      domain: "localhost",
      path: "/",
      expires: Math.floor((Date.now() + SESSION_MAX_AGE_MS) / 1000),
      httpOnly: false,
      secure: false,
      sameSite: "Lax",
    },
  ]);

  await page.goto(`${BASE}/dashboard/profile`, { waitUntil: "networkidle" });
  await page.getByText(/تذكيرات الدفع التلقائية/).scrollIntoViewIfNeeded();
  await shot(page, "settings-reminders-ar");

  await page.goto(`${BASE}/dashboard/invoices`, { waitUntil: "networkidle" });
  await shot(page, "invoices-claim-badge-ar");

  await page.locator("table tbody tr").filter({ hasText: "101" }).getByRole("button").click();
  await page.getByRole("menuitem").first().click();
  await page.waitForTimeout(800);
  await shot(page, "invoice-view-claim-badge-ar");
  await page.keyboard.press("Escape");

  const tokenAr = shareToken(shareArId);
  const cTokenAr = claimToken(shareArId);
  await page.goto(
    `${BASE}/invoice/${shareArId}?token=${tokenAr}&claimToken=${encodeURIComponent(cTokenAr)}`,
    { waitUntil: "networkidle" }
  );
  await shot(page, "share-already-paid-ar");

  // Email HTML screenshots via data URL
  for (const locale of ["en", "ar"]) {
    const html = await (
      await import("fs/promises")
    ).readFile(path.join(OUT, `reminder-email-${locale}.html`), "utf8");
    await page.setContent(html, { waitUntil: "networkidle" });
    await shot(page, `reminder-email-${locale}`);
  }

  console.log("claimedId", claimedId);
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
