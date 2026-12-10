/**
 * Optional artifact capture — skipped unless EMAIL_SCREENSHOTS=1.
 * OUT_DIR defaults to /opt/cursor/artifacts/emails
 */
import { createServer } from "http";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { createElement, type ReactElement } from "react";
import { render } from "@react-email/render";
import { chromium } from "@playwright/test";
import { describe, expect, it } from "vitest";

import ContactFormEmail from "../templates/contactForm";
import NewInvoiceEmail from "../templates/newInvoice";
import ReminderInvoiceEmail from "../templates/reminderInvoice";
import SystemAlertEmail from "../templates/systemAlert";
import UpdatedInvoiceEmail from "../templates/updatedInvoice";
import WelcomeEmail from "../templates/welcomeEmail";
import type { Locale } from "@/i18n/config";

const enabled = process.env.EMAIL_SCREENSHOTS === "1";
const OUT = process.env.OUT_DIR || "/opt/cursor/artifacts/emails";
const MARK = path.join(process.cwd(), "public/email-mark.png");

const invoiceProps = {
  clientName: "Sara Hassan",
  invoiceNumber: "58",
  invoiceDueDate: "15 January 2027",
  invoiceAmount: "EGP 18,000.00",
  invoiceLink: "https://invoice.wemaad.net/api/invoice/demo",
};

describe.skipIf(!enabled)("email screenshot artifacts", () => {
  it(
    "renders EN and AR PNGs for every template",
    async () => {
      await mkdir(OUT, { recursive: true });
      const markBuf = await readFile(MARK);
      const markDataUrl = `data:image/png;base64,${markBuf.toString("base64")}`;

      const server = createServer((req, res) => {
        if (req.url?.startsWith("/email-mark.png")) {
          res.writeHead(200, { "Content-Type": "image/png" });
          res.end(markBuf);
          return;
        }
        res.writeHead(404);
        res.end();
      });
      await new Promise<void>((resolve) =>
        server.listen(0, "127.0.0.1", () => resolve()),
      );
      const address = server.address();
      if (!address || typeof address === "string") {
        throw new Error("asset server failed");
      }
      process.env.NEXT_PUBLIC_APP_URL = `http://127.0.0.1:${address.port}`;

      const jobs: Array<{ name: string; node: ReactElement }> = [];
      for (const locale of ["en", "ar"] as Locale[]) {
        jobs.push(
          {
            name: `new-invoice-${locale}`,
            node: createElement(NewInvoiceEmail, { ...invoiceProps, locale }),
          },
          {
            name: `updated-invoice-${locale}`,
            node: createElement(UpdatedInvoiceEmail, { ...invoiceProps, locale }),
          },
          {
            name: `reminder-invoice-${locale}`,
            node: createElement(ReminderInvoiceEmail, { ...invoiceProps, locale }),
          },
          {
            name: `magic-link-${locale}`,
            node: createElement(WelcomeEmail, {
              url: "https://invoice.wemaad.net/api/auth/callback/email",
              locale,
            }),
          },
          {
            name: `contact-form-${locale}`,
            node: createElement(ContactFormEmail, {
              firstName: "Omar",
              lastName: "Farouk",
              email: "omar@nilestudio.test",
              message:
                locale === "ar"
                  ? "أرغب في معرفة المزيد عن الخطة الاحترافية."
                  : "I'd like to learn more about the Pro plan.",
              locale,
            }),
          },
          {
            name: `system-alert-${locale}`,
            node: createElement(SystemAlertEmail, {
              title: locale === "ar" ? "فشل مهمة مجدولة" : "Scheduled job failed",
              message:
                locale === "ar"
                  ? "فشلت مهمة الفواتير المتكررة. راجع لوحة المراقبة."
                  : "The recurring invoices cron failed. Check the monitoring panel.",
              href: "/admin/monitoring",
              locale,
            }),
          },
        );
      }

      const browser = await chromium.launch({ headless: true });
      const page = await browser.newPage({
        viewport: { width: 720, height: 1200 },
        deviceScaleFactor: 2,
      });

      const written: string[] = [];
      for (const job of jobs) {
        let html = await render(job.node);
        html = html.replaceAll(
          /src="[^"]*email-mark\.png"/g,
          `src="${markDataUrl}"`,
        );
        await writeFile(path.join(OUT, `${job.name}.html`), html, "utf8");
        await page.setContent(html, { waitUntil: "load" });
        const pngPath = path.join(OUT, `${job.name}.png`);
        await page.locator("body").screenshot({ path: pngPath, type: "png" });
        written.push(pngPath);
      }

      await browser.close();
      server.close();
      expect(written).toHaveLength(12);
    },
    120_000,
  );
});
