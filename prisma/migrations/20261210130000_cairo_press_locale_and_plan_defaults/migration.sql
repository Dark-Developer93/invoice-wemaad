-- Cairo Press redesign: per-user UI locale, per-invoice PDF/email language,
-- and ensure PlanConfig rows exist on fresh databases.
--
-- Idempotent / preview-safe:
-- - ADD COLUMN IF NOT EXISTS for locale/language
-- - Heal PlanConfig schema drift (missing columns on some preview DBs)
-- - INSERT missing PlanConfig rows only (ON CONFLICT DO NOTHING)
--
-- Existing PlanConfig rows are NEVER updated — admin edits are preserved.
-- Brand-new databases get Cairo Press defaults via the INSERT below.

-- AlterTable: UI locale + invoice language
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "locale" TEXT NOT NULL DEFAULT 'en';
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "language" TEXT NOT NULL DEFAULT 'en';

-- Heal PlanConfig columns that may be missing on drifted preview DBs.
-- (Production that ran 20260808232921 + 20260809085941 already has these;
-- IF NOT EXISTS makes this a no-op there.)
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "price" INTEGER;
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "invoiceLimit" INTEGER;
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "emailLimit" INTEGER;
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "recurringInvoices" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "analytics" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "customBranding" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "teamCollaboration" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "apiAccess" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "multiUser" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "description" TEXT NOT NULL DEFAULT '';
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "extraFeatures" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "PlanConfig" ADD COLUMN IF NOT EXISTS "popular" BOOLEAN NOT NULL DEFAULT false;

-- Insert Cairo Press defaults only when a plan row is missing.
-- ON CONFLICT ("plan") DO NOTHING — never overwrite existing admin values.
INSERT INTO "PlanConfig" (
  "id", "plan", "price", "invoiceLimit", "emailLimit",
  "recurringInvoices", "analytics", "customBranding",
  "teamCollaboration", "apiAccess", "multiUser",
  "description", "extraFeatures", "popular", "updatedAt"
)
VALUES
  (
    gen_random_uuid()::text, 'FREE', 0, 10, 20,
    false, false, false, false, false, false,
    'For freelancers getting started',
    ARRAY[
      'Client management',
      'PDF generation & secure sharing',
      'Invoice email delivery',
      'English & Arabic invoices'
    ]::TEXT[],
    false, CURRENT_TIMESTAMP
  ),
  (
    gen_random_uuid()::text, 'STARTER', 9, 25, 50,
    true, true, false, false, false, false,
    'For growing solo businesses',
    ARRAY[
      'Everything in Free',
      'Recurring invoice automation',
      'Financial reports & analytics',
      'Priority email support'
    ]::TEXT[],
    false, CURRENT_TIMESTAMP
  ),
  (
    gen_random_uuid()::text, 'PRO', 19, 100, 500,
    true, true, true, false, false, false,
    'For established freelancers & studios',
    ARRAY[
      'Everything in Starter',
      'Company logo on PDF',
      'Higher invoice & email limits',
      'Priority support'
    ]::TEXT[],
    true, CURRENT_TIMESTAMP
  ),
  (
    gen_random_uuid()::text, 'BUSINESS', NULL, NULL, NULL,
    true, true, true, false, false, false,
    'Custom limits for larger workloads',
    ARRAY[
      'Everything in Pro',
      'Custom invoice & email limits',
      'Dedicated onboarding help',
      'Priority support'
    ]::TEXT[],
    false, CURRENT_TIMESTAMP
  )
ON CONFLICT ("plan") DO NOTHING;
