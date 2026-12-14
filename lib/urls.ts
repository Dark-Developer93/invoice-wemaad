import crypto from "crypto";
import { env } from "@/lib/env";

/** Default signed PDF share-link lifetime (~30 days). */
export const INVOICE_SHARE_TTL_SECONDS = 30 * 24 * 60 * 60;

function hmacPayload(invoiceId: string, expiresAtUnix: number): string {
  return crypto
    .createHmac("sha256", env.AUTH_SECRET)
    .update(`${invoiceId}:${expiresAtUnix}`)
    .digest("hex");
}

/**
 * Public app origin for links, sitemap, robots, and invoice emails.
 *
 * Resolution order:
 * 1. Production: NEXT_PUBLIC_APP_URL (e.g. https://invoice.wemaad.net), then
 *    VERCEL_PROJECT_PRODUCTION_URL — never VERCEL_URL (that is a per-deployment
 *    hostname and breaks custom domains / long-lived emailed share links).
 * 2. Preview deployments: VERCEL_URL so the preview links to itself.
 * 3. Local / non-Vercel: NEXT_PUBLIC_APP_URL, then AUTH_URL / NEXTAUTH_URL.
 *
 * Reads process.env directly (not the validated `env` proxy) so build-time
 * callers (sitemap/robots) work without the full secret-bearing schema.
 */
export function getBaseUrl(): string {
  if (process.env.VERCEL_ENV === "production") {
    if (process.env.NEXT_PUBLIC_APP_URL) {
      return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    }
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
      return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
    }
  }

  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.AUTH_URL ||
    process.env.NEXTAUTH_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
    "http://localhost:3000";
  return raw.replace(/\/$/, "");
}

/**
 * Stable origin for assets embedded in outbound email HTML.
 *
 * Always prefers NEXT_PUBLIC_APP_URL (custom domain) over per-deployment
 * VERCEL_URL / preview hosts — those 308-redirect to the custom domain, and
 * many email image proxies do not follow redirects.
 */
export function getEmailAssetBaseUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  return getBaseUrl();
}

/** Public PNG mark used in Cairo Press email headers (not SVG — clients block SVG). */
export const EMAIL_BRAND_LOGO_PATH = "/email-mark.png";

/** Absolute https URL for the WeMaAd brand mark in transactional emails. */
export function getEmailBrandLogoUrl(): string {
  return `${getEmailAssetBaseUrl()}${EMAIL_BRAND_LOGO_PATH}`;
}

/** Signed public HTML share page (summary + PDF + payment claim). */
export function getInvoiceShareUrl(
  invoiceId: string,
  ttlSeconds: number = INVOICE_SHARE_TTL_SECONDS
): string {
  const expiresAtUnix = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = hmacPayload(invoiceId, expiresAtUnix);
  const token = `${expiresAtUnix}.${sig}`;
  return `${getBaseUrl()}/invoice/${invoiceId}?token=${token}`;
}

/** Signed PDF download URL (API route). */
export function getInvoicePdfUrl(
  invoiceId: string,
  ttlSeconds: number = INVOICE_SHARE_TTL_SECONDS
): string {
  const expiresAtUnix = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = hmacPayload(invoiceId, expiresAtUnix);
  const token = `${expiresAtUnix}.${sig}`;
  return `${getBaseUrl()}/api/invoice/${invoiceId}?token=${token}`;
}

/** @deprecated Prefer getInvoiceShareUrl for client-facing links. */
export function getInvoiceUrl(
  invoiceId: string,
  ttlSeconds: number = INVOICE_SHARE_TTL_SECONDS
): string {
  return getInvoiceShareUrl(invoiceId, ttlSeconds);
}

export type InvoiceTokenVerification =
  | { valid: true }
  | { valid: false; reason: "invalid" | "expired" };

export function verifyInvoiceToken(
  invoiceId: string,
  token: string
): InvoiceTokenVerification {
  try {
    if (!token) return { valid: false, reason: "invalid" };

    const parts = token.split(".");
    if (parts.length !== 2) return { valid: false, reason: "invalid" };

    const [expiresRaw, sig] = parts;
    const expiresAtUnix = Number(expiresRaw);
    if (!Number.isFinite(expiresAtUnix) || !sig) {
      return { valid: false, reason: "invalid" };
    }

    const expected = hmacPayload(invoiceId, expiresAtUnix);
    if (sig.length !== expected.length) {
      return { valid: false, reason: "invalid" };
    }
    const ok = crypto.timingSafeEqual(
      Buffer.from(sig, "hex"),
      Buffer.from(expected, "hex")
    );
    if (!ok) return { valid: false, reason: "invalid" };

    if (Math.floor(Date.now() / 1000) > expiresAtUnix) {
      return { valid: false, reason: "expired" };
    }

    return { valid: true };
  } catch {
    return { valid: false, reason: "invalid" };
  }
}
