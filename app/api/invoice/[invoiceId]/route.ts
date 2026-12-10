import { NextRequest, NextResponse } from "next/server";
import { loadInvoiceForSignedLink, renderInvoicePDF } from "@/lib/invoicePdf";
import { verifyInvoiceToken } from "@/lib/urls";

export async function GET(
  request: NextRequest,
  {
    params,
  }: {
    params: Promise<{ invoiceId: string }>;
  }
) {
  try {
    const { invoiceId } = await params;

    const token = request.nextUrl.searchParams.get("token");
    const verification = verifyInvoiceToken(invoiceId, token ?? "");
    if (!verification.valid) {
      if (verification.reason === "expired") {
        return NextResponse.json(
          { error: "This invoice link has expired. Ask the sender for a new link." },
          { status: 410 }
        );
      }
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Token-authorized (not session): signed link for customers opening an
    // emailed invoice. One query — the render reuses this row.
    const invoice = await loadInvoiceForSignedLink(invoiceId);

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const pdfBuffer = await renderInvoicePDF(invoice);

    return new NextResponse(pdfBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="invoice-${invoice.invoiceName}.pdf"`,
      },
    });
  } catch (error) {
    console.error("[GET_INVOICE]", error);
    return NextResponse.json(
      { error: "Failed to generate invoice" },
      { status: 500 }
    );
  }
}
