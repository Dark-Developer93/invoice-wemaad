import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";

const prisma = new PrismaClient();

/**
 * Cairo Press defaults for brand-new PlanConfig rows only.
 * Never updates existing rows — admin edits stay intact (matches migration policy).
 */
const PLAN_DEFAULTS = [
  {
    plan: "FREE",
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
      "Tax/VAT & discounts",
      "3 invoice templates (Classic, Modern, Minimal)",
    ],
    popular: false,
  },
  {
    plan: "STARTER",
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
  {
    plan: "PRO",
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
      "Company logo & brand accent color",
      "Higher invoice & email limits",
      "Priority support",
    ],
    popular: true,
  },
  {
    plan: "BUSINESS",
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
];

async function main() {
  const inserted = await prisma.planConfig.createMany({
    data: PLAN_DEFAULTS.map((row) => ({
      id: randomUUID(),
      ...row,
      updatedAt: new Date(),
    })),
    skipDuplicates: true,
  });
  console.log(`PlanConfig: inserted ${inserted.count} missing row(s) (existing rows untouched)`);

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    throw new Error(
      "ADMIN_EMAIL environment variable is required to seed the admin account.\n" +
        "Example: ADMIN_EMAIL=you@example.com npx prisma db seed"
    );
  }

  const result = await prisma.user.updateMany({
    where: { email: adminEmail },
    data: { isAdmin: true },
  });

  if (result.count === 0) {
    throw new Error(
      `No user found with email "${adminEmail}". The user must sign up before the seed can run.`
    );
  }

  console.log(`Admin privileges granted to: ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error(e.message ?? e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
