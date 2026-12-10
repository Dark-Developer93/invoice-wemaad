-- Cairo Press redesign: per-user UI locale, per-invoice PDF/email language,
-- and updated PlanConfig defaults (Free 10 invoices, Pro $19).
--
-- FLAG: Do not run against production until reviewed. Apply with
--   pnpm prisma migrate deploy
-- after merging (and after security PR #43). Existing PlanConfig rows are
-- updated in place; admin edits made after this migration will not be reverted
-- by re-running the UPDATE (it is not idempotent against later admin changes).

-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "locale" TEXT NOT NULL DEFAULT 'en';

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "language" TEXT NOT NULL DEFAULT 'en';

-- Update plan defaults to match Cairo Press pricing / limits.
-- Marketing copy only lists features that exist (no trial, teams, or API).
UPDATE "PlanConfig" SET
  "price" = 0,
  "invoiceLimit" = 10,
  "emailLimit" = 20,
  "recurringInvoices" = false,
  "analytics" = false,
  "customBranding" = false,
  "teamCollaboration" = false,
  "apiAccess" = false,
  "multiUser" = false,
  "description" = 'For freelancers getting started',
  "extraFeatures" = ARRAY[
    'Client management',
    'PDF generation & secure sharing',
    'Invoice email delivery',
    'English & Arabic invoices'
  ],
  "popular" = false,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'FREE';

UPDATE "PlanConfig" SET
  "price" = 9,
  "invoiceLimit" = 25,
  "emailLimit" = 50,
  "recurringInvoices" = true,
  "analytics" = true,
  "customBranding" = false,
  "teamCollaboration" = false,
  "apiAccess" = false,
  "multiUser" = false,
  "description" = 'For growing solo businesses',
  "extraFeatures" = ARRAY[
    'Everything in Free',
    'Recurring invoice automation',
    'Financial reports & analytics',
    'Priority email support'
  ],
  "popular" = false,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'STARTER';

UPDATE "PlanConfig" SET
  "price" = 19,
  "invoiceLimit" = 100,
  "emailLimit" = 500,
  "recurringInvoices" = true,
  "analytics" = true,
  "customBranding" = true,
  "teamCollaboration" = false,
  "apiAccess" = false,
  "multiUser" = false,
  "description" = 'For established freelancers & studios',
  "extraFeatures" = ARRAY[
    'Everything in Starter',
    'Company logo on PDF',
    'Higher invoice & email limits',
    'Priority support'
  ],
  "popular" = true,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'PRO';

UPDATE "PlanConfig" SET
  "price" = NULL,
  "invoiceLimit" = NULL,
  "emailLimit" = NULL,
  "recurringInvoices" = true,
  "analytics" = true,
  "customBranding" = true,
  "teamCollaboration" = false,
  "apiAccess" = false,
  "multiUser" = false,
  "description" = 'Custom limits for larger workloads',
  "extraFeatures" = ARRAY[
    'Everything in Pro',
    'Custom invoice & email limits',
    'Dedicated onboarding help',
    'Priority support'
  ],
  "popular" = false,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'BUSINESS';
