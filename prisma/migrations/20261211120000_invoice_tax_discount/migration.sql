-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('NONE', 'PERCENTAGE', 'FIXED');

-- AlterTable Invoice: tax/VAT + discount (backwards-compatible defaults)
ALTER TABLE "Invoice"
  ADD COLUMN "taxRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN "taxLabel" VARCHAR(50),
  ADD COLUMN "discountType" "DiscountType" NOT NULL DEFAULT 'NONE',
  ADD COLUMN "discountValue" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- AlterTable RecurringInvoice: same fields so generated invoices inherit them
ALTER TABLE "RecurringInvoice"
  ADD COLUMN "taxRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN "taxLabel" VARCHAR(50),
  ADD COLUMN "discountType" "DiscountType" NOT NULL DEFAULT 'NONE',
  ADD COLUMN "discountValue" DECIMAL(12,2) NOT NULL DEFAULT 0;
