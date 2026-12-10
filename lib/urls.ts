import crypto from "crypto";
import { env } from "@/lib/env";

/** Default lifetime for signed public PDF share links (~30 days). */
export const INVOICE_SHARE_LINK_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type InvoiceTokenStatus = "valid" | "invalid" | "expired";

function hmacPayload(invoiceId: string, expiresAtUnix: number): string {
  return crypto
    .createHmac("sha256", env.AUTH_SECRET)
    .update(`${invoiceId}:${expiresAtUnix}`)
    .digest("hex");
}

function signToken(invoiceId: string, expiresAtUnix: number): string {
  return `${expiresAtUnix}.${hmacPayload(invoiceId, expiresAtUnix)}`;
}

// VERCEL_URL is auto-set by Vercel on every deployment (production + PR previews).
// It has no scheme, so we prepend https://. Fall back to NEXT_PUBLIC_APP_URL for
// local dev and non-Vercel hosts.
//
// Reads process.env directly rather than the validated `env` proxy: this is
// called from app/sitemap.ts and app/robots.ts, which Next.js executes at
// build time, so it must not require the full (secret-bearing) env schema to
// be present just to resolve a public URL.
export function getBaseUrl(): string {
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function getInvoiceUrl(
  invoiceId: string,
  options?: { expiresAtMs?: number; nowMs?: number }
): string {
  const nowMs = options?.nowMs ?? Date.now();
  const expiresAtMs = options?.expiresAtMs ?? nowMs + INVOICE_SHARE_LINK_TTL_MS;
  const expiresAtUnix = Math.floor(expiresAtMs / 1000);
  const token = signToken(invoiceId, expiresAtUnix);
  return `${getBaseUrl()}/api/invoice/${invoiceId}?token=${token}`;
}

export function verifyInvoiceToken(
  invoiceId: string,
  token: string,
  nowMs: number = Date.now()
): InvoiceTokenStatus {
  try {
    const sep = token.indexOf(".");
    if (sep <= 0) return "invalid";

    const expiresAtUnix = Number(token.slice(0, sep));
    const signature = token.slice(sep + 1);
    if (!Number.isFinite(expiresAtUnix) || expiresAtUnix <= 0 || !signature) {
      return "invalid";
    }

    const expected = hmacPayload(invoiceId, expiresAtUnix);
    if (signature.length !== expected.length) return "invalid";
    if (!crypto.timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"))) {
      return "invalid";
    }

    if (nowMs >= expiresAtUnix * 1000) return "expired";
    return "valid";
  } catch {
    return "invalid";
  }
}
