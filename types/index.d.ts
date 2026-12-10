export type Currency = "USD" | "EUR" | "EGP";

export interface InvoiceEmailProps {
  clientName: string;
  invoiceNumber: string;
  invoiceDueDate: string;
  invoiceAmount: string;
  invoiceLink: string;
  /** Optional "I've already paid" link (reminders / share). */
  claimPaidLink?: string;
}

export interface ContactFormEmailProps {
  firstName: string;
  lastName: string;
  email: string;
  message: string;
}

export interface SystemAlertEmailProps {
  title: string;
  message: string;
  href?: string;
}

export interface ClientPaymentClaimEmailProps {
  issuerName?: string;
  clientName: string;
  invoiceNumber: string;
  invoiceName: string;
  invoiceAmount: string;
  note?: string;
  dashboardLink: string;
}
