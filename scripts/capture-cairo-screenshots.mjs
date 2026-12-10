import { randomBytes } from "crypto";
import { mkdir } from "fs/promises";
import path from "path";
import { chromium } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = process.env.OUT_DIR || "/opt/cursor/artifacts/cairo-press";
const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000;

async function seed() {
  const prisma = new PrismaClient();
  const email = "screenshot@example.test";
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

  const overdue = await prisma.invoice.create({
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
      invoiceNumber: 58,
      language: "en",
      items: [
        { description: "Brand identity", quantity: 1, rate: 8000 },
        { description: "Landing page", quantity: 1, rate: 10000 },
      ],
      userId: user.id,
      clientId: client.id,
    },
  });

  await prisma.invoice.create({
    data: {
      invoiceName: "Arabic retainer",
      total: 9500,
      status: "PAID",
      date: new Date(),
      dueDate: 7,
      fromName: "WeMaAd Studio",
      fromEmail: "billing@wemaad.net",
      fromAddress: "Cairo, Egypt",
      currency: "EGP",
      invoiceNumber: 59,
      language: "ar",
      items: [{ description: "Monthly consulting", quantity: 1, rate: 9500 }],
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
  return { sessionToken, overdueId: overdue.id };
}

async function shot(page, name) {
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log("wrote", file);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const { sessionToken, overdueId } = await seed();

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

  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await shot(page, "after-landing-en-desktop");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "networkidle" });
  await shot(page, "after-landing-en-mobile");

  await page.setViewportSize({ width: 1440, height: 900 });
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
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await shot(page, "after-landing-ar-desktop");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "networkidle" });
  await shot(page, "after-landing-ar-mobile");

  await page.setViewportSize({ width: 1440, height: 900 });
  await context.addCookies([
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

  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  await shot(page, "after-dashboard-en-desktop");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "networkidle" });
  await shot(page, "after-dashboard-en-mobile");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/dashboard/invoices`, { waitUntil: "networkidle" });
  await shot(page, "after-invoices-en-desktop");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "networkidle" });
  await shot(page, "after-invoices-en-mobile");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/dashboard/invoices`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /new invoice/i }).first().click();
  await page.waitForTimeout(1000);
  await shot(page, "after-new-invoice-en-desktop");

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
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  await shot(page, "after-dashboard-ar-desktop");
  await page.goto(`${BASE}/dashboard/invoices`, { waitUntil: "networkidle" });
  await shot(page, "after-invoices-ar-desktop");

  // Authenticated PDF download (EN invoice)
  const pdfRes = await page.request.get(`${BASE}/api/invoice/${overdueId}`);
  console.log("pdf status", pdfRes.status(), overdueId);
  if (pdfRes.ok()) {
    const buf = Buffer.from(await pdfRes.body());
    const pdfPath = path.join(OUT, "after-invoice-pdf-en.pdf");
    await mkdir(OUT, { recursive: true });
    const { writeFile } = await import("fs/promises");
    await writeFile(pdfPath, buf);
    console.log("wrote", pdfPath);
  }

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
