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
import NewInvoiceEmail from "../templates/newInvoice";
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

describe("email templates", () => {
  it("renders Arabic invoice email as RTL with translated labels", async () => {
    const html = await render(NewInvoiceEmail({ ...invoiceProps, locale: "ar" }));
    expect(html).toContain('lang="ar"');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain(ar.Emails.dueDate);
    expect(html).toContain(ar.Emails.totalAmount);
  });

  it("renders English invoice email as LTR", async () => {
    const html = await render(NewInvoiceEmail(invoiceProps));
    expect(html).toContain('lang="en"');
    expect(html).toContain('dir="ltr"');
    expect(html).toContain(en.Emails.invoiceNumber);
  });

  it("renders the Arabic magic link email", async () => {
    const html = await render(WelcomeEmail({ url: "https://x.test/a", locale: "ar" }));
    expect(html).toContain('dir="rtl"');
    expect(html).toContain(ar.Emails.magicLinkCta);
  });
});
