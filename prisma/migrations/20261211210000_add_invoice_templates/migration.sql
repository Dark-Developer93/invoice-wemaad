-- Invoice visual templates (CLASSIC = existing Cairo Press layout).
-- Backwards-compatible defaults: existing users/invoices keep CLASSIC.
-- Does NOT modify any PlanConfig rows.

CREATE TYPE "InvoiceTemplate" AS ENUM ('CLASSIC', 'MODERN', 'MINIMAL');

ALTER TABLE "User"
ADD COLUMN "defaultInvoiceTemplate" "InvoiceTemplate" NOT NULL DEFAULT 'CLASSIC';

ALTER TABLE "Invoice"
ADD COLUMN "template" "InvoiceTemplate" NOT NULL DEFAULT 'CLASSIC';

ALTER TABLE "RecurringInvoice"
ADD COLUMN "template" "InvoiceTemplate" NOT NULL DEFAULT 'CLASSIC';
