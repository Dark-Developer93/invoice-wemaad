/**
 * Business logo + brand accent helpers for custom branding (Pro+).
 * Logos are stored as validated data URLs (or legacy http(s) URLs).
 * Accent colors are normalized #RRGGBB hex strings.
 */

/** Default brand accent — Cairo Press teal ink. */
export const DEFAULT_BRAND_ACCENT = "#0F766E";

/** WeMaAd product chrome (used when custom branding is off). */
export const WEMAAD_ACCENT = "#1BD8EB";

/** Curated presets shown in the branding color picker. */
export const BRAND_ACCENT_PRESETS = [
  "#0F766E", // teal ink (default)
  "#1BD8EB", // Cairo Press cyan
  "#0C0F16", // ink
  "#1E3A5F", // navy
  "#B91C1C", // crimson
  "#B45309", // amber
  "#2F6B4F", // forest
  "#6D28D9", // violet
] as const;

/** Max raw image bytes before base64 (~512 KiB → ~700 KiB data URL). */
export const MAX_LOGO_BYTES = 512 * 1024;

/** MIME types accepted on upload. */
export const ALLOWED_LOGO_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
] as const;

export type AllowedLogoMime = (typeof ALLOWED_LOGO_MIME_TYPES)[number];

/** Formats @react-pdf/pdfkit can embed reliably. */
export const PDF_SAFE_LOGO_MIME_TYPES = ["image/png", "image/jpeg"] as const;

const HEX_COLOR_RE = /^#([0-9A-Fa-f]{6})$/;
const DATA_URL_RE =
  /^data:(image\/(?:png|jpeg|jpg|webp|svg\+xml));base64,([A-Za-z0-9+/=\s]+)$/i;

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_RE.test(value.trim());
}

/** Normalize to uppercase #RRGGBB, or null if invalid. */
export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return null;
  return trimmed.toUpperCase();
}

/**
 * Resolve the accent to paint when custom branding is active.
 * Invalid / empty values fall back to the default teal.
 */
export function resolveBrandAccentColor(
  value: string | null | undefined
): string {
  if (!value) return DEFAULT_BRAND_ACCENT;
  return normalizeHexColor(value) ?? DEFAULT_BRAND_ACCENT;
}

/**
 * Accent for a surface: product cyan when branding is gated off,
 * otherwise the user's (or default) brand color.
 */
export function accentForBranding(
  showCustomBranding: boolean,
  brandAccentColor: string | null | undefined
): string {
  if (!showCustomBranding) return WEMAAD_ACCENT;
  return resolveBrandAccentColor(brandAccentColor);
}

export type ParsedLogoDataUrl = {
  mime: AllowedLogoMime;
  base64: string;
  byteLength: number;
};

export type LogoValidationError =
  | "empty"
  | "invalid_format"
  | "unsupported_type"
  | "too_large"
  | "invalid_base64";

export function parseLogoDataUrl(
  dataUrl: string
):
  | { ok: true; value: ParsedLogoDataUrl }
  | { ok: false; error: LogoValidationError } {
  const trimmed = dataUrl.trim();
  if (!trimmed) return { ok: false, error: "empty" };

  const match = DATA_URL_RE.exec(trimmed);
  if (!match) return { ok: false, error: "invalid_format" };

  let mime = match[1].toLowerCase();
  if (mime === "image/jpg") mime = "image/jpeg";

  if (
    !(ALLOWED_LOGO_MIME_TYPES as readonly string[]).includes(mime)
  ) {
    return { ok: false, error: "unsupported_type" };
  }

  const base64 = match[2].replace(/\s+/g, "");
  if (!base64 || /[^A-Za-z0-9+/=]/.test(base64)) {
    return { ok: false, error: "invalid_base64" };
  }

  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  const byteLength = Math.floor((base64.length * 3) / 4) - padding;
  if (byteLength <= 0) return { ok: false, error: "invalid_base64" };
  if (byteLength > MAX_LOGO_BYTES) return { ok: false, error: "too_large" };

  return {
    ok: true,
    value: {
      mime: mime as AllowedLogoMime,
      base64,
      byteLength,
    },
  };
}

/** True when the URL points at a public Vercel Blob object. */
export function isVercelBlobPublicUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host.endsWith(".public.blob.vercel-storage.com") ||
      host.endsWith(".blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

/**
 * True when the stored logo/stamp can be passed to @react-pdf Image safely.
 * Accepts PNG/JPEG data URLs (legacy) and our Vercel Blob https URLs.
 * Rejects third-party hotlinks (timeouts / AVIF / hotlink protection).
 */
export function isPdfSafeLogoSrc(src: string | null | undefined): boolean {
  if (!src) return false;
  const trimmed = src.trim();

  if (trimmed.startsWith("data:")) {
    const parsed = parseLogoDataUrl(trimmed);
    if (!parsed.ok) return false;
    return (PDF_SAFE_LOGO_MIME_TYPES as readonly string[]).includes(
      parsed.value.mime
    );
  }

  return isVercelBlobPublicUrl(trimmed);
}

function isAppOriginAssetUrl(url: URL): boolean {
  const app = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (!app) return false;
  try {
    return url.origin === new URL(app).origin;
  } catch {
    return false;
  }
}

/**
 * True when a logo src is safe to embed in email HTML.
 *
 * Only our Vercel Blob URLs (or same-origin app assets like /email-mark.png)
 * are accepted. Third-party hotlinks and data: URIs are rejected — Gmail
 * strips data URIs; external hosts time out / serve AVIF / block proxies.
 */
export function isEmailSafeLogoSrc(src: string | null | undefined): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed || trimmed.startsWith("data:")) return false;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (host.endsWith(".vercel.app")) return false;

    // Public Blob URLs are uploaded by us as PNG/JPEG with a stable Content-Type.
    if (isVercelBlobPublicUrl(trimmed)) return true;

    if (isAppOriginAssetUrl(url)) {
      const path = url.pathname.toLowerCase();
      return (
        path.endsWith(".png") ||
        path.endsWith(".jpg") ||
        path.endsWith(".jpeg")
      );
    }

    return false;
  } catch {
    return false;
  }
}

/** Email-safe company logo URL, or undefined to fall back to the brand mark. */
export function resolveEmailCompanyLogoUrl(
  src: string | null | undefined
): string | undefined {
  if (!isEmailSafeLogoSrc(src)) return undefined;
  return src!.trim();
}

export type BrandingAssetError =
  | LogoValidationError
  | "conversion_failed"
  | "fetch_failed"
  | "upload_failed";

export function logoValidationMessage(error: BrandingAssetError): string {
  switch (error) {
    case "empty":
      return "Please choose a logo image.";
    case "invalid_format":
      return "Logo must be a PNG, JPG, or WebP image.";
    case "unsupported_type":
      return "Unsupported image type. Use PNG, JPG, or WebP.";
    case "too_large":
      return `Logo must be ${Math.floor(MAX_LOGO_BYTES / 1024)}KB or smaller.`;
    case "invalid_base64":
      return "Logo data is corrupted. Try another file.";
    case "conversion_failed":
      return "Could not process that image. Try a PNG or JPG instead.";
    case "fetch_failed":
      return "Could not download that image URL. Try uploading a file instead.";
    case "upload_failed":
      return "Could not store the image. Please try again.";
    default: {
      const _exhaustive: never = error;
      return _exhaustive;
    }
  }
}
