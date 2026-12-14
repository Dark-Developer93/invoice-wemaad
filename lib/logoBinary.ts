import "server-only";

import {
  MAX_LOGO_BYTES,
  parseLogoDataUrl,
} from "@/lib/branding";

export type RasterLogoPayload = {
  buffer: Buffer;
  contentType: "image/png" | "image/jpeg";
};

/**
 * Decode a stored company logo data URL into raster bytes for the public
 * email logo route. SVG is rejected; WebP is converted to PNG via sharp.
 * Legacy http(s) URLs are not fetched — return null (email uses them directly).
 */
export async function decodeStoredLogoToRaster(
  companyLogoUrl: string
): Promise<RasterLogoPayload | null> {
  const parsed = parseLogoDataUrl(companyLogoUrl);
  if (!parsed.ok) return null;

  const { mime, base64 } = parsed.value;
  if (mime === "image/svg+xml") return null;

  const input = Buffer.from(base64, "base64");
  if (input.byteLength <= 0 || input.byteLength > MAX_LOGO_BYTES) return null;

  if (mime === "image/png") {
    return { buffer: input, contentType: "image/png" };
  }
  if (mime === "image/jpeg") {
    return { buffer: input, contentType: "image/jpeg" };
  }

  if (mime === "image/webp") {
    try {
      const sharp = (await import("sharp")).default;
      const png = await sharp(input).png().toBuffer();
      if (png.byteLength <= 0 || png.byteLength > MAX_LOGO_BYTES) return null;
      return { buffer: png, contentType: "image/png" };
    } catch {
      return null;
    }
  }

  return null;
}
