export type Currency = "USD" | "EUR" | "EGP";

export interface InvoiceEmailAmountLine {
  label: string;
  value: string;
}

export interface InvoiceEmailProps {
  clientName: string;
  invoiceNumber: string;
  invoiceDueDate: string;
  invoiceAmount: string;
  invoiceLink: string;
  /** Optional "I've already paid" link (reminders / share). */
  claimPaidLink?: string;
  /** Optional subtotal / discount / tax lines above the grand total. */
  amountBreakdown?: InvoiceEmailAmountLine[];
  /** Custom branding (Pro+) — accent hex and optional Vercel Blob logo URL. */
  brandAccentColor?: string;
  companyLogoUrl?: string;
  companyName?: string;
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

export interface TeamInviteEmailProps {
  inviterName: string;
  teamName: string;
  role: "ADMIN" | "MEMBER" | "VIEWER";
  inviteUrl: string;
  expiresInDays: number;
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
