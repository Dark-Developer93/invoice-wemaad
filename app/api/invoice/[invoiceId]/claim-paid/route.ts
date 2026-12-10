import { NextRequest, NextResponse } from "next/server";

import { claimInvoiceAlreadyPaid } from "@/lib/paymentClaims";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ invoiceId: string }> }
) {
  const { invoiceId } = await context.params;

  let body: {
    claimToken?: string;
    shareToken?: string;
    note?: string;
  } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const result = await claimInvoiceAlreadyPaid({
    invoiceId,
    claimToken: body.claimToken,
    shareToken: body.shareToken ?? request.nextUrl.searchParams.get("token"),
    note: body.note,
    rateLimitKey: ip,
  });

  if (!result.ok) {
    const status =
      result.error === "rate_limited"
        ? 429
        : result.error === "expired"
          ? 410
          : result.error === "not_found"
            ? 404
            : result.error === "already_paid"
              ? 409
              : 401;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({
    ok: true,
    alreadyClaimed: result.alreadyClaimed,
  });
}
