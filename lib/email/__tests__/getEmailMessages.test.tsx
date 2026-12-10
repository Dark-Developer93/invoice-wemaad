import { describe, expect, it } from "vitest";
import { render } from "@react-email/render";

import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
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

const invoiceProps = {
  clientName: "Sara",
  invoiceNumber: "12",
  invoiceDueDate: "1 January 2027",
  invoiceAmount: "$100.00",
  invoiceLink: "https://example.com/i/1",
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

describe("Cairo Press email templates", () => {
  it("renders Arabic invoice email as RTL with translated labels and summary", async () => {
    const html = await render(NewInvoiceEmail({ ...invoiceProps, locale: "ar" }));
    expect(html).toContain('lang="ar"');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain(ar.Emails.dueDate);
    expect(html).toContain(ar.Emails.totalAmount);
    expect(html).toContain(ar.Emails.footerSite);
    expect(html).toContain("email-mark.png");
    expect(html).toContain("#1BD8EB");
  });

  it("renders English invoice email as LTR with Cairo Press chrome", async () => {
    const html = await render(NewInvoiceEmail(invoiceProps));
    expect(html).toContain('lang="en"');
    expect(html).toContain('dir="ltr"');
    expect(html).toContain(en.Emails.invoiceNumber);
    expect(html).toContain(en.Emails.footerSite);
    expect(html).toContain("wemaad.net");
    expect(html).not.toContain("linear-gradient");
  });

  it("renders updated and reminder invoice emails", async () => {
    const updated = await render(UpdatedInvoiceEmail(invoiceProps));
    const reminder = await render(ReminderInvoiceEmail(invoiceProps));
    expect(updated).toContain(en.Emails.updatedInvoiceHeading);
    expect(reminder).toContain(en.Emails.reminderHeading);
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

  it("renders contact form and system alert shells", async () => {
    const contact = await render(
      ContactFormEmail({
        firstName: "A",
        lastName: "B",
        email: "a@b.test",
        message: "Hello",
        locale: "en",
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
    expect(contact).toContain(en.Emails.contactHeading);
    expect(contact).toContain("email-mark.png");
    expect(alert).toContain(en.Emails.systemAlertViewAdmin);
    expect(alert).toContain("cp-btn");
  });
});
