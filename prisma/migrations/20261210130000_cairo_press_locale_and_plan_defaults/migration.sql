-- Cairo Press redesign: per-user UI locale, per-invoice PDF/email language,
-- and updated PlanConfig defaults (Free 10 invoices, Pro $19).
--
-- Idempotent / preview-safe:
-- - ADD COLUMN IF NOT EXISTS for locale/language (safe to re-run)
-- - Heal PlanConfig schema drift (some preview DBs had PlanConfig without
--   the boolean feature columns from 20260808232921)
-- - Ensure one PlanConfig row per PlanType before UPDATEing
-- - TEXT[] casts on extraFeatures literals
--
-- FLAG: Do not run against production until reviewed. Apply with
--   pnpm prisma migrate deploy
-- after merging (and after security PR #43).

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

-- Ensure a row exists for each plan before we UPDATE defaults.
INSERT INTO "PlanConfig" (
  "id", "plan", "price", "invoiceLimit", "emailLimit",
  "recurringInvoices", "analytics", "customBranding",
  "teamCollaboration", "apiAccess", "multiUser",
  "description", "extraFeatures", "popular", "updatedAt"
)
VALUES
  (gen_random_uuid()::text, 'FREE',     0,    10,  20,   false, false, false, false, false, false, '', ARRAY[]::TEXT[], false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'STARTER',  9,    25,  50,   true,  true,  false, false, false, false, '', ARRAY[]::TEXT[], false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'PRO',      19,   100, 500,  true,  true,  true,  false, false, false, '', ARRAY[]::TEXT[], true,  CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'BUSINESS', NULL, NULL, NULL, true,  true,  true,  false, false, false, '', ARRAY[]::TEXT[], false, CURRENT_TIMESTAMP)
ON CONFLICT ("plan") DO NOTHING;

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
  ]::TEXT[],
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
  ]::TEXT[],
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
  ]::TEXT[],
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
  ]::TEXT[],
  "popular" = false,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "plan" = 'BUSINESS';
