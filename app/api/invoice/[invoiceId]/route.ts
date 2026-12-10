import { NextRequest, NextResponse } from "next/server";
import { loadInvoiceForSignedLink, renderInvoicePDF } from "@/lib/invoicePdf";
import { getBaseUrl, verifyInvoiceToken } from "@/lib/urls";

function wantsHtmlDocument(request: NextRequest): boolean {
  const dest = request.headers.get("sec-fetch-dest");
  if (dest === "document") return true;
  const accept = request.headers.get("accept") ?? "";
  return accept.startsWith("text/html");
}

function shareErrorRedirect(reason: "expired" | "invalid" | "notFound") {
  return NextResponse.redirect(
    new URL(`/share/error?reason=${reason}`, getBaseUrl()),
    303
  );
}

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
    const html = wantsHtmlDocument(request);

    const token = request.nextUrl.searchParams.get("token");
    const verification = verifyInvoiceToken(invoiceId, token ?? "");
    if (!verification.valid) {
      if (verification.reason === "expired") {
        if (html) return shareErrorRedirect("expired");
        return NextResponse.json(
          { error: "This invoice link has expired. Ask the sender for a new link." },
          { status: 410 }
        );
      }
      if (html) return shareErrorRedirect("invalid");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Token-authorized (not session): signed link for customers opening an
    // emailed invoice. One query — the render reuses this row.
    const invoice = await loadInvoiceForSignedLink(invoiceId);

    if (!invoice) {
      if (html) return shareErrorRedirect("notFound");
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
