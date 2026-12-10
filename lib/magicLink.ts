/**
 * Magic-link helpers that keep Auth.js email tokens off the GET path used by
 * email security scanners / link previewers.
 *
 * Auth.js emails the Nodemailer callback URL
 * (`/api/auth/callback/nodemailer?token=…&email=…`). That route calls
 * `adapter.useVerificationToken`, which *deletes* the single-use token.
 * Prefetch GETs therefore burn the link before a human can click it.
 *
 * We rewrite the emailed URL to `/auth/verify?…` (no token consumption on GET).
 * A deliberate Sign-in form then GETs the real Auth.js callback.
 */

export const MAGIC_LINK_CALLBACK_PATH = "/api/auth/callback/nodemailer";
export const MAGIC_LINK_LANDING_PATH = "/auth/verify";

export type MagicLinkParams = {
  token: string;
  email: string;
  callbackUrl?: string;
};

function isSafeCallbackUrl(value: string): boolean {
  // Auth.js typically stores a same-origin absolute URL or a relative path.
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Parse token/email(/callbackUrl) from either the Auth.js callback URL or the
 * intermediate landing URL query string.
 */
export function parseMagicLinkParams(
  searchParams: URLSearchParams | Record<string, string | string[] | undefined>
): MagicLinkParams | null {
  const get = (key: string): string | null => {
    if (searchParams instanceof URLSearchParams) {
      const value = searchParams.get(key);
      return value && value.length > 0 ? value : null;
    }
    const raw = searchParams[key];
    if (typeof raw === "string" && raw.length > 0) return raw;
    if (Array.isArray(raw) && typeof raw[0] === "string" && raw[0].length > 0) {
      return raw[0];
    }
    return null;
  };

  const token = get("token");
  const email = get("email");
  if (!token || !email) return null;

  const callbackUrl = get("callbackUrl") ?? undefined;
  if (callbackUrl && !isSafeCallbackUrl(callbackUrl)) return null;

  return { token, email, callbackUrl };
}

/** Rewrite an Auth.js Nodemailer callback URL into the intermediate landing URL. */
export function toMagicLinkLandingUrl(authCallbackUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(authCallbackUrl);
  } catch {
    throw new Error("Invalid magic-link callback URL");
  }

  if (!parsed.pathname.endsWith(MAGIC_LINK_CALLBACK_PATH)) {
    throw new Error("Magic-link URL is not a Nodemailer callback");
  }

  const params = parseMagicLinkParams(parsed.searchParams);
  if (!params) {
    throw new Error("Magic-link URL is missing token or email");
  }

  const landing = new URL(MAGIC_LINK_LANDING_PATH, parsed.origin);
  landing.searchParams.set("token", params.token);
  landing.searchParams.set("email", params.email);
  if (params.callbackUrl) {
    landing.searchParams.set("callbackUrl", params.callbackUrl);
  }
  return landing.toString();
}

/** Build the real Auth.js callback URL that consumes the verification token. */
export function buildAuthCallbackUrl(
  origin: string,
  params: MagicLinkParams
): string {
  const url = new URL(MAGIC_LINK_CALLBACK_PATH, origin);
  url.searchParams.set("token", params.token);
  url.searchParams.set("email", params.email);
  if (params.callbackUrl) {
    url.searchParams.set("callbackUrl", params.callbackUrl);
  }
  return url.pathname + url.search;
}
