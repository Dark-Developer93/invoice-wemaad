import { Prisma } from "@prisma/client";
import { pdf } from "@react-pdf/renderer";
import { InvoicePDF } from "@/components/pdf/InvoicePDF";
import prisma from "@/lib/db";
import { getPlanConfig } from "@/lib/planConfig";
import type { PlanType } from "@/lib/plans";

// Deliberately NOT a "use server" module. Everything exported from a server
// action file is callable by any client with arbitrary arguments — PDF
// rendering used to live in app/actions/generate-invoice.tsx behind a
// `skipAuthCheck` parameter, which let any logged-in user download any other
// user's invoice PDF by passing `true`. Authorization belongs to callers:
// generateInvoicePDF (session owner) and the signed-link route (HMAC token).

const invoicePdfInclude = {
  client: {
    include: {
      addresses: { where: { isDefault: true }, take: 1 },
      contactPersons: { where: { isPrimary: true }, take: 1 },
    },
  },
  User: {
    select: {
      plan: true,
      companyName: true,
      companyEmail: true,
      companyAddress: true,
      companyTaxId: true,
      companyLogoUrl: true,
      brandAccentColor: true,
      stampsUrl: true,
      bankName: true,
      bankAccountName: true,
      bankAccountNumber: true,
      bankSwiftCode: true,
      bankIBAN: true,
      bankAddress: true,
    },
  },
} satisfies Prisma.InvoiceInclude;

export type InvoiceWithRelations = Prisma.InvoiceGetPayload<{
  include: typeof invoicePdfInclude;
}>;

/** Owner download path — ownership is enforced in the WHERE clause. */
export function loadOwnedInvoiceForPdf(
  invoiceId: string,
  userId: string
): Promise<InvoiceWithRelations | null> {
  return prisma.invoice.findUnique({
    where: { id: invoiceId, userId },
    include: invoicePdfInclude,
  });
}

/**
 * Signed public share-link path. Call only after HMAC/token verification in
 * the route handler — this lookup is intentionally unscoped by userId.
 */
export function loadInvoiceForSignedLink(
  invoiceId: string
): Promise<InvoiceWithRelations | null> {
  return prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: invoicePdfInclude,
  });
}

export async function renderInvoicePDF(
  invoice: InvoiceWithRelations
): Promise<ArrayBuffer> {
  const plan = (invoice.User?.plan ?? "FREE") as PlanType;
  const planConfig = await getPlanConfig(plan);
  const pdfDoc = await pdf(
    <InvoicePDF
      invoice={invoice}
      showCustomBranding={planConfig.customBranding}
    />
  );
  const blob = await pdfDoc.toBlob();
  return blob.arrayBuffer();
}
