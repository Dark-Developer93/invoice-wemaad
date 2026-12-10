import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const sendMail = vi.fn().mockResolvedValue({ messageId: "mock-message-id" });
const createTransport = vi.fn(() => ({ sendMail }));

vi.mock("nodemailer", () => ({
  default: {
    createTransport,
  },
}));

vi.mock("@react-email/render", () => ({
  render: vi.fn().mockResolvedValue("<html>mock</html>"),
}));

vi.mock("@/lib/env", () => ({
  env: {
    EMAIL_SERVER_HOST: "smtp.example.com",
    EMAIL_SERVER_PORT: 465,
    EMAIL_SERVER_USER: "user",
    EMAIL_SERVER_PASSWORD: "pass",
    EMAIL_FROM: "hello@example.com",
  },
}));

vi.mock("../templates/newInvoice", () => ({
  default: vi.fn(() => null),
}));
vi.mock("../templates/updatedInvoice", () => ({
  default: vi.fn(() => null),
}));
vi.mock("../templates/reminderInvoice", () => ({
  default: vi.fn(() => null),
}));
vi.mock("../templates/contactForm", () => ({
  default: vi.fn(() => null),
}));
vi.mock("../templates/systemAlert", () => ({
  default: vi.fn(() => null),
}));

describe("sendEmail with nodemailer 10 mock transport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("builds an SMTP transport and sends through it", async () => {
    // Re-import after resetModules so the lazy transporter singleton is fresh.
    const { sendEmail, getEmailTransporter, __resetEmailTransporterForTests } =
      await import("../index");
    __resetEmailTransporterForTests();

    await sendEmail({
      to: "client@example.com",
      templateName: "contactForm",
      variables: {
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.com",
        message: "Hello from the contact form",
      },
    });

    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.example.com",
        port: 465,
        secure: true,
        auth: { user: "user", pass: "pass" },
      })
    );

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "client@example.com",
        subject: expect.stringContaining("contact form"),
        html: "<html>mock</html>",
        from: expect.objectContaining({
          name: "InvoiceWeMaAd",
          address: "hello@example.com",
        }),
      })
    );

    // Second send reuses the same transporter (nodemailer 10 singleton path).
    await sendEmail({
      to: "other@example.com",
      templateName: "contactForm",
      variables: {
        firstName: "Grace",
        lastName: "Hopper",
        email: "grace@example.com",
        message: "Second message",
      },
    });
    expect(createTransport).toHaveBeenCalledTimes(1);
    expect(await getEmailTransporter()).toBeTruthy();
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  it("rejects invalid recipient addresses before calling sendMail", async () => {
    const { sendEmail } = await import("../index");

    await expect(
      sendEmail({
        to: "not-an-email",
        templateName: "contactForm",
        variables: {
          firstName: "X",
          lastName: "Y",
          email: "x@example.com",
          message: "Nope",
        },
      })
    ).rejects.toThrow();

    expect(sendMail).not.toHaveBeenCalled();
  });
});
