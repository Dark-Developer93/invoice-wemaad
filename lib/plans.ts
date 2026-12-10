export type PlanType = "FREE" | "STARTER" | "PRO" | "BUSINESS";

export const PLAN_ORDER: PlanType[] = ["FREE", "STARTER", "PRO", "BUSINESS"];

export const PLAN_NAMES: Record<PlanType, string> = {
  FREE: "Free",
  STARTER: "Starter",
  PRO: "Pro",
  BUSINESS: "Business",
};

/** Approximate EGP display prices for marketing (manual billing; USD is source of truth). */
export const PLAN_PRICE_EGP: Record<PlanType, number | null> = {
  FREE: 0,
  STARTER: 449,
  PRO: 949,
  BUSINESS: null,
};

export interface PlanConfigData {
  price: number | null;
  invoiceLimit: number | null;
  emailLimit: number | null;
  recurringInvoices: boolean;
  analytics: boolean;
  customBranding: boolean;
  teamCollaboration: boolean;
  apiAccess: boolean;
  multiUser: boolean;
  // Public marketing copy — see the PlanConfig model comment in
  // schema.prisma for why these are separate from the fields above.
  description: string;
  extraFeatures: string[];
  popular: boolean;
}

// Values a plan falls back to if its PlanConfig row is ever missing (should
// only happen before the seed migration runs, or if a row is deleted
// directly in the DB outside the admin UI). The admin-editable source of
// truth is the PlanConfig table — see lib/planConfig.ts.
export const DEFAULT_PLAN_CONFIG: Record<PlanType, PlanConfigData> = {
  FREE: {
    price: 0,
    invoiceLimit: 10,
    emailLimit: 20,
    recurringInvoices: false,
    analytics: false,
    customBranding: false,
    teamCollaboration: false,
    apiAccess: false,
    multiUser: false,
    description: "For freelancers getting started",
    extraFeatures: [
      "Client management",
      "PDF generation & secure sharing",
      "Invoice email delivery",
      "English & Arabic invoices",
    ],
    popular: false,
  },
  STARTER: {
    price: 9,
    invoiceLimit: 25,
    emailLimit: 50,
    recurringInvoices: true,
    analytics: true,
    customBranding: false,
    teamCollaboration: false,
    apiAccess: false,
    multiUser: false,
    description: "For growing solo businesses",
    extraFeatures: [
      "Everything in Free",
      "Recurring invoice automation",
      "Financial reports & analytics",
      "Priority email support",
    ],
    popular: false,
  },
  PRO: {
    price: 19,
    invoiceLimit: 100,
    emailLimit: 500,
    recurringInvoices: true,
    analytics: true,
    customBranding: true,
    teamCollaboration: false,
    apiAccess: false,
    multiUser: false,
    description: "For established freelancers & studios",
    extraFeatures: [
      "Everything in Starter",
      "Company logo on PDF",
      "Higher invoice & email limits",
      "Priority support",
    ],
    popular: true,
  },
  BUSINESS: {
    price: null,
    invoiceLimit: null,
    emailLimit: null,
    recurringInvoices: true,
    analytics: true,
    customBranding: true,
    teamCollaboration: false,
    apiAccess: false,
    multiUser: false,
    description: "Custom limits for larger workloads",
    extraFeatures: [
      "Everything in Pro",
      "Custom invoice & email limits",
      "Dedicated onboarding help",
      "Priority support",
    ],
    popular: false,
  },
};
