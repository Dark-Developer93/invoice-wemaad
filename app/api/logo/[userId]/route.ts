import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

import prisma from "@/lib/db";
import { decodeStoredLogoToRaster } from "@/lib/logoBinary";
import { verifyCompanyLogoToken } from "@/lib/urls";

/**
 * Public company logo for email clients.
 * Auth: HMAC token (not session). No locale redirects — middleware leaves
 * `/api/*` alone except dashboard/reports. Returns raw PNG/JPEG only.
 */
export async function GET(
  request: NextRequest,
  {
    params,
  }: {
    params: Promise<{ userId: string }>;
  }
) {
  try {
    const { userId } = await params;
    const token = request.nextUrl.searchParams.get("token") ?? "";

    // Invalid token → 404 (no existence leak / enumeration).
    if (!verifyCompanyLogoToken(userId, token)) {
      return new NextResponse(null, { status: 404 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { companyLogoUrl: true },
    });

    if (!user?.companyLogoUrl) {
      return new NextResponse(null, { status: 404 });
    }

    const decoded = await decodeStoredLogoToRaster(user.companyLogoUrl);
    if (!decoded) {
      return new NextResponse(null, { status: 404 });
    }

    const etag = `"${crypto
      .createHash("sha256")
      .update(decoded.buffer)
      .digest("hex")
      .slice(0, 16)}"`;

    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    return new NextResponse(new Uint8Array(decoded.buffer), {
      status: 200,
      headers: {
        "Content-Type": decoded.contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        ETag: etag,
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    console.error("[GET_COMPANY_LOGO]", error);
    return new NextResponse(null, { status: 500 });
  }
}
