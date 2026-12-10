import crypto from "crypto";
import { env } from "@/lib/env";

export type ActionTokenPurpose = "payment_claim";

/** Default lifetime for payment-claim links (~30 days, matches share links). */
export const PAYMENT_CLAIM_TTL_SECONDS = 30 * 24 * 60 * 60;

function hmacPayload(
  invoiceId: string,
  purpose: ActionTokenPurpose,
  expiresAtUnix: number
): string {
  return crypto
    .createHmac("sha256", env.AUTH_SECRET)
    .update(`${purpose}:${invoiceId}:${expiresAtUnix}`)
    .digest("hex");
}

export function createActionToken(
  invoiceId: string,
  purpose: ActionTokenPurpose,
  ttlSeconds: number = PAYMENT_CLAIM_TTL_SECONDS
): string {
  const expiresAtUnix = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = hmacPayload(invoiceId, purpose, expiresAtUnix);
  return `${expiresAtUnix}.${sig}`;
}

export type ActionTokenVerification =
  | { valid: true }
  | { valid: false; reason: "invalid" | "expired" };

export function verifyActionToken(
  invoiceId: string,
  purpose: ActionTokenPurpose,
  token: string
): ActionTokenVerification {
  try {
    if (!token) return { valid: false, reason: "invalid" };

    const parts = token.split(".");
    if (parts.length !== 2) return { valid: false, reason: "invalid" };

    const [expiresRaw, sig] = parts;
    const expiresAtUnix = Number(expiresRaw);
    if (!Number.isFinite(expiresAtUnix) || !sig) {
      return { valid: false, reason: "invalid" };
    }

    const expected = hmacPayload(invoiceId, purpose, expiresAtUnix);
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
