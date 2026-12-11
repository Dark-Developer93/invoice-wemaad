export type PlanType = "FREE" | "STARTER" | "PRO" | "BUSINESS";

export const PLAN_ORDER: PlanType[] = ["FREE", "STARTER", "PRO", "BUSINESS"];

export const PLAN_NAMES: Record<PlanType, string> = {
  FREE: "Free",
  STARTER: "Starter",
  PRO: "Pro",
  BUSINESS: "Business",
};

/**
 * Approximate EGP/USD rate for marketing hints only.
 * USD amounts always come from PlanConfig (or DEFAULT_PLAN_CONFIG fallback);
 * EGP is derived so admin price edits stay consistent on the pricing page.
 */
export const EGP_PER_USD = 50;

/** Derive approximate EGP from a PlanConfig USD price (null = custom / contact sales). */
export function planPriceEgp(usd: number | null): number | null {
  if (usd === null) return null;
  if (usd === 0) return 0;
  return Math.round(usd * EGP_PER_USD);
}

export interface PlanConfigData {
  price: number | null;
  invoiceLimit: number | null;
  emailLimit: number | null;
  /** Max active members + pending invites; null = unlimited. */
  seatLimit: number | null;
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
    seatLimit: 1,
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
      "Tax/VAT & discounts",
      "3 invoice templates (Classic, Modern, Minimal)",
    ],
    popular: false,
  },
  STARTER: {
    price: 9,
    invoiceLimit: 25,
    emailLimit: 50,
    seatLimit: 1,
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
    seatLimit: 5,
    recurringInvoices: true,
    analytics: true,
    customBranding: true,
    teamCollaboration: true,
    apiAccess: false,
    multiUser: false,
    description: "For established freelancers & studios",
    extraFeatures: [
      "Everything in Starter",
      "Company logo & brand accent color",
      "Higher invoice & email limits",
      "Advanced analytics (coming soon)",
      "Team collaboration",
      "Up to 5 seats",
      "Basic API access (coming soon)",
      "Priority support",
    ],
    popular: true,
  },
  BUSINESS: {
    price: null,
    invoiceLimit: null,
    emailLimit: null,
    seatLimit: null,
    recurringInvoices: true,
    analytics: true,
    customBranding: true,
    teamCollaboration: true,
    apiAccess: false,
    multiUser: true,
    description: "Custom limits for larger workloads",
    extraFeatures: [
      "Everything in Pro",
      "Custom invoice & email limits",
      "Dedicated onboarding help",
      "Multi-user access",
      "Unlimited seats",
      "Advanced API access (coming soon)",
      "Full custom branding",
      "Custom integrations (coming soon)",
      "Dedicated support",
      "SLA guarantee (coming soon)",
    ],
    popular: false,
  },
};

/** True when the plan's seat limit allows inviting teammates. */
export function planAllowsTeamSeats(config: Pick<PlanConfigData, "seatLimit">): boolean {
  return config.seatLimit === null || config.seatLimit > 1;
}

/**
 * Strip obsolete "(coming soon)" markers for team features that have shipped,
 * without mutating PlanConfig DB rows. Used when rendering marketing extras.
 */
export function normalizePlanExtraFeatures(
  features: string[],
  config: Pick<PlanConfigData, "seatLimit" | "teamCollaboration" | "multiUser">,
): string[] {
  const allowsTeams = planAllowsTeamSeats(config) || config.teamCollaboration || config.multiUser;
  return features.map((feature) => {
    if (!allowsTeams) return feature;
    if (feature === "Team collaboration (coming soon)") return "Team collaboration";
    if (feature === "Multi-user access (coming soon)") return "Multi-user access";
    return feature;
  });
}

/** Fallback EGP hints derived from DEFAULT_PLAN_CONFIG USD — prefer planPriceEgp(dbPrice). */
export const PLAN_PRICE_EGP: Record<PlanType, number | null> = {
  FREE: planPriceEgp(DEFAULT_PLAN_CONFIG.FREE.price),
  STARTER: planPriceEgp(DEFAULT_PLAN_CONFIG.STARTER.price),
  PRO: planPriceEgp(DEFAULT_PLAN_CONFIG.PRO.price),
  BUSINESS: planPriceEgp(DEFAULT_PLAN_CONFIG.BUSINESS.price),
};
