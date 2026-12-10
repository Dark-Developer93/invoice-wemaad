import { createHmac } from "crypto";
import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { E2E_USER_EMAIL } from "./global-setup";

// The link in an invoice email is opened by the user's *customer*, who has no
// account and no session. It's authorized only by the HMAC token in the URL
// (lib/urls.ts). These tests run in a browser context with no cookies at all
// to make sure nothing (middleware, auth changes, route refactors) ever puts
// that link behind a login.

const SHARE_TTL_SECONDS = 30 * 24 * 60 * 60;

function tokenFor(invoiceId: string, ttlSeconds = SHARE_TTL_SECONDS): string {
  const expiresAtUnix = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = createHmac("sha256", process.env.AUTH_SECRET!)
    .update(`${invoiceId}:${expiresAtUnix}`)
    .digest("hex");
  return `${expiresAtUnix}.${sig}`;
}

let invoiceId: string;
let clientId: string;

test.beforeAll(async () => {
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: E2E_USER_EMAIL } });
    const client = await prisma.client.create({
      data: { userId: user.id, name: `E2E Share Link Client ${Date.now()}` },
    });
    clientId = client.id;
    const invoice = await prisma.invoice.create({
      data: {
        userId: user.id,
        clientId,
        invoiceName: "Share link test",
        invoiceNumber: 900000 + Math.floor(Math.random() * 99999),
        status: "PENDING",
        date: new Date(),
        dueDate: 14,
        fromName: "E2E User",
        fromEmail: E2E_USER_EMAIL,
        fromAddress: "1 Test Street",
        currency: "USD",
        items: [{ description: "Consulting", quantity: 2, rate: 150 }],
        total: 300,
      },
    });
    invoiceId = invoice.id;
  } finally {
    await prisma.$disconnect();
  }
});

test.afterAll(async () => {
  const prisma = new PrismaClient();
  try {
    await prisma.invoice.deleteMany({ where: { clientId } });
    await prisma.client.delete({ where: { id: clientId } }).catch(() => {});
  } finally {
    await prisma.$disconnect();
  }
});

test.describe("public invoice share link (customer without an account)", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("opens the PDF with a valid token and no session", { tag: "@smoke" }, async ({
    request,
    context,
  }) => {
    expect(await context.cookies()).toHaveLength(0);

    const res = await request.get(`/api/invoice/${invoiceId}?token=${tokenFor(invoiceId)}`, {
      maxRedirects: 0,
    });

    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("application/pdf");
    expect(res.headers()["content-disposition"]).toContain("inline");
    expect((await res.body()).subarray(0, 5).toString()).toBe("%PDF-");
  });

  test("rejects a missing or tampered token", { tag: "@smoke" }, async ({ request }) => {
    const missing = await request.get(`/api/invoice/${invoiceId}`, { maxRedirects: 0 });
    expect(missing.status()).toBe(401);

    const [exp, sig] = tokenFor(invoiceId).split(".");
    const tampered = `${exp}.${sig.slice(0, -4)}0000`;
    const bad = await request.get(`/api/invoice/${invoiceId}?token=${tampered}`, {
      maxRedirects: 0,
    });
    expect(bad.status()).toBe(401);
  });

  test("rejects an expired share link with 410", { tag: "@smoke" }, async ({ request }) => {
    const expired = tokenFor(invoiceId, -60);
    const res = await request.get(`/api/invoice/${invoiceId}?token=${expired}`, {
      maxRedirects: 0,
    });
    expect(res.status()).toBe(410);
    const body = await res.json();
    expect(body.error).toMatch(/expired/i);
  });
});
