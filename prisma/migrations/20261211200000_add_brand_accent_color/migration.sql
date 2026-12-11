-- Add optional brand accent color for custom branding (Pro+).
-- Nullable for backwards compatibility with existing users.
-- Does not modify any PlanConfig (or other) data rows.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "brandAccentColor" TEXT;
