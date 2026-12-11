"use server";

import { auth } from "@/lib/auth";
import { loadOwnedInvoiceForPdf, renderInvoicePDF } from "@/lib/invoicePdf";
import { userCanAccessOwnerWorkspace } from "@/lib/team/access";
import prisma from "@/lib/db";

// Callable from the browser (invoice list "Download"), so arguments are
// attacker-controlled: always authorize via the session and scope the lookup
// to a workspace the caller can access. The public signed-link route uses
// loadInvoiceForSignedLink + renderInvoicePDF from lib/invoicePdf instead.
export async function generateInvoicePDF(invoiceId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      throw new Error("Unauthorized");
    }

    const meta = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      select: { userId: true },
    });
    if (!meta?.userId) {
      throw new Error("Invoice not found");
    }

    const allowed = await userCanAccessOwnerWorkspace(session.user.id, meta.userId);
    if (!allowed) {
      throw new Error("Invoice not found");
    }

    const invoice = await loadOwnedInvoiceForPdf(invoiceId, meta.userId);
    if (!invoice) {
      throw new Error("Invoice not found");
    }

    return await renderInvoicePDF(invoice);
  } catch (error) {
    console.error("[GENERATE_INVOICE_PDF]", error);
    throw error;
  }
}
