import type { Transporter } from "nodemailer";
import { z } from "zod";

import {
  InvoiceEmailProps,
  ContactFormEmailProps,
  SystemAlertEmailProps,
  ClientPaymentClaimEmailProps,
  TeamInviteEmailProps,
} from "@/types";
import { env } from "@/lib/env";
import { defaultLocale, type Locale } from "@/i18n/config";
import { getEmailMessages, type EmailMessageKey } from "./getEmailMessages";

// Lazy singleton — created on first send, not at module load, so Next.js
// build-time page-data collection doesn't require email env vars or make
// live SMTP network calls. Nodemailer itself is dynamically imported so
// cold starts for non-email routes don't pay for it.
let _transporter: Transporter | null = null;
export async function getEmailTransporter(): Promise<Transporter> {
  if (!_transporter) {
    const nodemailer = await import("nodemailer");
    _transporter = nodemailer.default.createTransport({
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

const EMAIL_SUBJECT_KEYS = {
  newInvoice: "newInvoiceSubject",
  updatedInvoice: "updatedInvoiceSubject",
  reminderInvoice: "reminderSubject",
  contactForm: "contactSubject",
  systemAlert: "systemAlertSubject",
  clientPaymentClaim: "clientClaimSubject",
  teamInvite: "teamInviteSubject",
} as const satisfies Record<
  | "newInvoice"
  | "updatedInvoice"
  | "reminderInvoice"
  | "contactForm"
  | "systemAlert"
  | "clientPaymentClaim"
  | "teamInvite",
  EmailMessageKey
>;

type InvoiceSendEmailProps = {
  to: string;
  templateName: "newInvoice" | "updatedInvoice" | "reminderInvoice";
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

type ClientPaymentClaimSendEmailProps = {
  to: string;
  templateName: "clientPaymentClaim";
  variables: ClientPaymentClaimEmailProps;
  locale?: Locale;
};

type TeamInviteSendEmailProps = {
  to: string;
  templateName: "teamInvite";
  variables: TeamInviteEmailProps;
  locale?: Locale;
};

export type SendEmailProps =
  | InvoiceSendEmailProps
  | ContactFormSendEmailProps
  | SystemAlertSendEmailProps
  | ClientPaymentClaimSendEmailProps
  | TeamInviteSendEmailProps;

export async function sendEmail(props: SendEmailProps) {
  const { to, templateName } = props;
  const locale = props.locale ?? defaultLocale;
  z.string().email().parse(to);

  const { render } = await import("@react-email/render");

  let emailHtml: string;
  switch (templateName) {
    case "contactForm": {
      const { default: ContactFormEmail } = await import("./templates/contactForm");
      emailHtml = await render(ContactFormEmail({ ...props.variables, locale }));
      break;
    }
    case "systemAlert": {
      const { default: SystemAlertEmail } = await import("./templates/systemAlert");
      emailHtml = await render(SystemAlertEmail({ ...props.variables, locale }));
      break;
    }
    case "newInvoice": {
      const { default: NewInvoiceEmail } = await import("./templates/newInvoice");
      emailHtml = await render(NewInvoiceEmail({ ...props.variables, locale }));
      break;
    }
    case "updatedInvoice": {
      const { default: UpdatedInvoiceEmail } = await import(
        "./templates/updatedInvoice"
      );
      emailHtml = await render(
        UpdatedInvoiceEmail({ ...props.variables, locale })
      );
      break;
    }
    case "reminderInvoice": {
      const { default: ReminderInvoiceEmail } = await import(
        "./templates/reminderInvoice"
      );
      emailHtml = await render(
        ReminderInvoiceEmail({ ...props.variables, locale })
      );
      break;
    }
    case "clientPaymentClaim": {
      const { default: ClientPaymentClaimEmail } = await import(
        "./templates/clientPaymentClaim"
      );
      emailHtml = await render(
        ClientPaymentClaimEmail({ ...props.variables, locale })
      );
      break;
    }
    case "teamInvite": {
      const { default: TeamInviteEmail } = await import("./templates/teamInvite");
      emailHtml = await render(TeamInviteEmail({ ...props.variables, locale }));
      break;
    }
    default: {
      const _exhaustive: never = templateName;
      throw new Error(`Unknown email template: ${_exhaustive}`);
    }
  }

  const transporter = await getEmailTransporter();
  await transporter.sendMail({
    from: { name: "InvoiceWeMaAd", address: env.EMAIL_FROM },
    to,
    subject: getEmailMessages(locale)[EMAIL_SUBJECT_KEYS[templateName]],
    html: emailHtml,
  });
}
