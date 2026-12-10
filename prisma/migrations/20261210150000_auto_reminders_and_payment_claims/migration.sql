-- Automatic payment reminders + client "I've already paid" claims.
-- Idempotent / preview-safe: ADD COLUMN IF NOT EXISTS, CREATE INDEX IF NOT EXISTS,
-- CREATE TABLE IF NOT EXISTS. NEVER touches PlanConfig rows.

-- User reminder preferences (OFF by default)
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "autoRemindersEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "autoReminderSteps" INTEGER[] NOT NULL DEFAULT ARRAY[-3, 0, 3, 7]::INTEGER[];

-- Invoice reminder / claim fields
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "autoRemindDisabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "remindersPaused" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "clientPaymentClaimedAt" TIMESTAMP(3);
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "clientPaymentClaimNote" TEXT;
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "lastReminderAt" TIMESTAMP(3);
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "lastReminderStep" INTEGER;

-- ReminderLog for per-step idempotency
CREATE TABLE IF NOT EXISTS "ReminderLog" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "step" INTEGER NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReminderLog_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ReminderLog_invoiceId_step_key'
  ) THEN
    ALTER TABLE "ReminderLog" ADD CONSTRAINT "ReminderLog_invoiceId_step_key" UNIQUE ("invoiceId", "step");
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ReminderLog_invoiceId_fkey'
  ) THEN
    ALTER TABLE "ReminderLog"
      ADD CONSTRAINT "ReminderLog_invoiceId_fkey"
      FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ReminderLog_userId_fkey'
  ) THEN
    ALTER TABLE "ReminderLog"
      ADD CONSTRAINT "ReminderLog_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "ReminderLog_userId_sentAt_idx" ON "ReminderLog"("userId", "sentAt");
CREATE INDEX IF NOT EXISTS "ReminderLog_invoiceId_idx" ON "ReminderLog"("invoiceId");

CREATE INDEX IF NOT EXISTS "Invoice_status_autoRemindDisabled_remindersPaused_idx"
  ON "Invoice"("status", "autoRemindDisabled", "remindersPaused");
CREATE INDEX IF NOT EXISTS "Invoice_userId_status_idx" ON "Invoice"("userId", "status");
