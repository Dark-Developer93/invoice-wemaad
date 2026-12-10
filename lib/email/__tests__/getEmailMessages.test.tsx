import { describe, expect, it } from "vitest";
import { render } from "@react-email/render";

import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import { formatCurrency } from "@/lib/formatCurrency";
import { formatDate } from "@/lib/formatDate";
import {
  emailDirection,
  formatEmailMessage,
  getEmailMessages,
  resolveEmailLocale,
} from "../getEmailMessages";
import ContactFormEmail from "../templates/contactForm";
import NewInvoiceEmail from "../templates/newInvoice";
import ReminderInvoiceEmail from "../templates/reminderInvoice";
import SystemAlertEmail from "../templates/systemAlert";
import UpdatedInvoiceEmail from "../templates/updatedInvoice";
import WelcomeEmail from "../templates/welcomeEmail";

const due = new Date(2027, 0, 15);
const arDue = formatDate.email(due, "ar");
const enDue = formatDate.email(due, "en");
const arAmount = formatCurrency({ amount: 18000, currency: "EGP", locale: "ar" });
const enAmount = formatCurrency({ amount: 18000, currency: "EGP", locale: "en" });

const invoicePropsEn = {
  clientName: "Sara Hassan",
  invoiceNumber: "58",
  invoiceDueDate: enDue,
  invoiceAmount: enAmount,
  invoiceLink: "https://example.com/i/1",
};

const invoicePropsAr = {
  ...invoicePropsEn,
  invoiceDueDate: arDue,
  invoiceAmount: arAmount,
};

describe("getEmailMessages", () => {
  it("returns the matching catalog without request context", () => {
    expect(getEmailMessages("en")).toBe(en.Emails);
    expect(getEmailMessages("ar")).toBe(ar.Emails);
  });

  it("keeps Emails key parity between en and ar", () => {
    expect(Object.keys(ar.Emails).sort()).toEqual(Object.keys(en.Emails).sort());
  });

  it("resolves the first valid locale, defaulting to en", () => {
    expect(resolveEmailLocale("ar", "en")).toBe("ar");
    expect(resolveEmailLocale(null, "ar")).toBe("ar");
    expect(resolveEmailLocale("fr", undefined)).toBe("en");
    expect(resolveEmailLocale()).toBe("en");
  });

  it("interpolates placeholders", () => {
    expect(formatEmailMessage("Hi {name}", { name: "A" })).toBe("Hi A");
    expect(emailDirection("ar")).toBe("rtl");
  });
});

describe("email locale formatting", () => {
  it("formats Arabic due dates like the invoice PDF (ar-EG long parts)", () => {
    expect(arDue).toBe(
      new Intl.DateTimeFormat("ar-EG", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(due),
    );
    expect(arDue).toContain("يناير");
    expect(arDue).not.toMatch(/January|2027 15|15 January/);
  });
});

describe("Cairo Press email templates", () => {
  it("renders Arabic invoice email with localized date, amount, and bidi isolation", async () => {
    const html = await render(NewInvoiceEmail({ ...invoicePropsAr, locale: "ar" }));
    expect(html).toContain('lang="ar"');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain(ar.Emails.dueDate);
    expect(html).toContain(ar.Emails.totalAmount);
    expect(html).toContain(arDue);
    expect(html).toContain(arAmount);
    expect(html).toContain('dir="auto"');
    expect(html).toContain("unicode-bidi:isolate");
    expect(html).toContain(ar.Emails.footerSite);
    expect(html).not.toMatch(/January 2027 15|15 January 2027/);
  });

  it("renders English invoice email as LTR with Cairo Press chrome", async () => {
    const html = await render(NewInvoiceEmail(invoicePropsEn));
    expect(html).toContain('lang="en"');
    expect(html).toContain('dir="ltr"');
    expect(html).toContain(en.Emails.invoiceNumber);
    expect(html).toContain(enDue);
    expect(html).toContain(en.Emails.footerSite);
    expect(html).toContain("wemaad.net");
    expect(html).not.toContain("linear-gradient");
  });

  it("renders updated and reminder invoice emails", async () => {
    const updated = await render(
      UpdatedInvoiceEmail({ ...invoicePropsEn, locale: "en" }),
    );
    const reminder = await render(
      ReminderInvoiceEmail({ ...invoicePropsAr, locale: "ar" }),
    );
    expect(updated).toContain(en.Emails.updatedInvoiceHeading);
    expect(reminder).toContain(ar.Emails.reminderHeading);
    expect(reminder).toContain(arDue);
    expect(reminder).toContain("#B91C1C");
  });

  it("renders the Arabic magic link email without legacy gradients", async () => {
    const html = await render(WelcomeEmail({ url: "https://x.test/a", locale: "ar" }));
    expect(html).toContain('dir="rtl"');
    expect(html).toContain(ar.Emails.magicLinkCta);
    expect(html).toContain(ar.Emails.footerSite);
    expect(html).not.toContain("linear-gradient");
    expect(html).not.toContain("WebkitBackgroundClip");
  });

  it("renders contact form and system alert shells with bidi isolation", async () => {
    const contact = await render(
      ContactFormEmail({
        firstName: "Omar",
        lastName: "Farouk",
        email: "omar@nilestudio.test",
        message: "Hello",
        locale: "ar",
      }),
    );
    const alert = await render(
      SystemAlertEmail({
        title: "Cron failed",
        message: "Recurring invoices errored",
        href: "/admin/monitoring",
        locale: "en",
      }),
    );
    expect(contact).toContain(ar.Emails.contactHeading);
    expect(contact).toContain('dir="auto"');
    expect(contact).toContain("omar@nilestudio.test");
    expect(alert).toContain(en.Emails.systemAlertViewAdmin);
    expect(alert).toContain("cp-btn");
  });
});
