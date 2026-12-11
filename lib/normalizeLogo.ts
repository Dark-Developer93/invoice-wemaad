import "server-only";

import {
  MAX_LOGO_BYTES,
  parseLogoDataUrl,
  type LogoValidationError,
} from "@/lib/branding";

/**
 * Convert WebP to PNG for PDF safety. SVG stays as-is for web surfaces
 * (PDF rendering skips non-raster logos via isPdfSafeLogoSrc).
 * Server-only — must not be imported from client components.
 */
export async function normalizeLogoForStorage(
  dataUrl: string
): Promise<
  | { ok: true; dataUrl: string }
  | { ok: false; error: LogoValidationError | "conversion_failed" }
> {
  const parsed = parseLogoDataUrl(dataUrl);
  if (!parsed.ok) return parsed;

  const { mime, base64 } = parsed.value;

  if (mime === "image/png" || mime === "image/jpeg") {
    return { ok: true, dataUrl: `data:${mime};base64,${base64}` };
  }

  if (mime === "image/svg+xml") {
    return { ok: true, dataUrl: `data:${mime};base64,${base64}` };
  }

  try {
    const sharp = (await import("sharp")).default;
    const input = Buffer.from(base64, "base64");
    const png = await sharp(input).png().toBuffer();
    if (png.byteLength > MAX_LOGO_BYTES) {
      return { ok: false, error: "too_large" };
    }
    return {
      ok: true,
      dataUrl: `data:image/png;base64,${png.toString("base64")}`,
    };
  } catch {
    return { ok: false, error: "conversion_failed" };
  }
}
