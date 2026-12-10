import nodemailer, { Transporter } from "nodemailer";
import { render } from "@react-email/render";
import { z } from "zod";

import NewInvoiceEmail from "./templates/newInvoice";
import UpdatedInvoiceEmail from "./templates/updatedInvoice";
import ReminderInvoiceEmail from "./templates/reminderInvoice";
import ContactFormEmail from "./templates/contactForm";
import SystemAlertEmail from "./templates/systemAlert";
import { InvoiceEmailProps, ContactFormEmailProps, SystemAlertEmailProps } from "@/types";
import { env } from "@/lib/env";
import { defaultLocale, type Locale } from "@/i18n/config";
import { getEmailMessages, type EmailMessageKey } from "./getEmailMessages";

// Lazy singleton — created on first send, not at module load, so Next.js
// build-time page-data collection doesn't require email env vars or make
// live SMTP network calls.
let _transporter: Transporter | null = null;
export function getEmailTransporter(): Transporter {
  if (!_transporter) {
    _transporter = nodemailer.createTransport({
      host: env.EMAIL_SERVER_HOST,
      port: env.EMAIL_SERVER_PORT,
      secure: true,
      auth: {
        user: env.EMAIL_SERVER_USER,
        pass: env.EMAIL_SERVER_PASSWORD,
      },
    });
  }
  return _transporter;
}

/** Test-only: clear the lazy SMTP singleton between cases. */
export function __resetEmailTransporterForTests(): void {
  _transporter = null;
}

const INVOICE_TEMPLATES = {
  newInvoice: NewInvoiceEmail,
  updatedInvoice: UpdatedInvoiceEmail,
  reminderInvoice: ReminderInvoiceEmail,
} as const;

const EMAIL_SUBJECT_KEYS = {
  newInvoice: "newInvoiceSubject",
  updatedInvoice: "updatedInvoiceSubject",
  reminderInvoice: "reminderSubject",
  contactForm: "contactSubject",
  systemAlert: "systemAlertSubject",
} as const satisfies Record<
  keyof typeof INVOICE_TEMPLATES | "contactForm" | "systemAlert",
  EmailMessageKey
>;

type InvoiceSendEmailProps = {
  to: string;
  templateName: keyof typeof INVOICE_TEMPLATES;
  variables: InvoiceEmailProps;
  locale?: Locale;
};

type ContactFormSendEmailProps = {
  to: string;
  templateName: "contactForm";
  variables: ContactFormEmailProps;
  locale?: Locale;
};

type SystemAlertSendEmailProps = {
  to: string;
  templateName: "systemAlert";
  variables: SystemAlertEmailProps;
  locale?: Locale;
};

export type SendEmailProps =
  | InvoiceSendEmailProps
  | ContactFormSendEmailProps
  | SystemAlertSendEmailProps;

export async function sendEmail(props: SendEmailProps) {
  const { to, templateName } = props;
  const locale = props.locale ?? defaultLocale;
  z.string().email().parse(to);

  const emailHtml =
    props.templateName === "contactForm"
      ? await render(ContactFormEmail({ ...props.variables, locale }))
      : props.templateName === "systemAlert"
      ? await render(SystemAlertEmail({ ...props.variables, locale }))
      : await render(
          INVOICE_TEMPLATES[props.templateName]({ ...props.variables, locale }),
        );

  await getEmailTransporter().sendMail({
    from: { name: "InvoiceWeMaAd", address: env.EMAIL_FROM },
    to,
    subject: getEmailMessages(locale)[EMAIL_SUBJECT_KEYS[templateName]],
    html: emailHtml,
  });
}
