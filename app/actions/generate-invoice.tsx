"use server";

import { auth } from "@/lib/auth";
import { loadOwnedInvoiceForPdf, renderInvoicePDF } from "@/lib/invoicePdf";

// Callable from the browser (invoice list "Download"), so arguments are
// attacker-controlled: always authorize via the session and scope the lookup
// to the caller's own invoices. The public signed-link route uses
// loadInvoiceForSignedLink + renderInvoicePDF from lib/invoicePdf instead.
export async function generateInvoicePDF(invoiceId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      throw new Error("Unauthorized");
    }

    const invoice = await loadOwnedInvoiceForPdf(invoiceId, session.user.id);
    if (!invoice) {
      throw new Error("Invoice not found");
    }

    return await renderInvoicePDF(invoice);
  } catch (error) {
    console.error("[GENERATE_INVOICE_PDF]", error);
    throw error;
  }
}
