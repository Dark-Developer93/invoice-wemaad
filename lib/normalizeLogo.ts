import "server-only";

import {
  MAX_LOGO_BYTES,
  parseLogoDataUrl,
  type LogoValidationError,
} from "@/lib/branding";
import { rasterizeImageBytes } from "@/lib/brandingAssets";

/**
 * Normalize an uploaded logo data URL to PNG/JPEG for storage/PDF/email.
 * SVG is rejected (email clients block it; PDF embedding is unreliable).
 * WebP/AVIF become PNG via sharp.
 * Server-only — must not be imported from client components.
 */
export async function normalizeLogoForStorage(
  dataUrl: string
): Promise<
  | { ok: true; dataUrl: string; contentType: "image/png" | "image/jpeg" }
  | { ok: false; error: LogoValidationError | "conversion_failed" }
> {
  const parsed = parseLogoDataUrl(dataUrl);
  if (!parsed.ok) return parsed;

  if (parsed.value.mime === "image/svg+xml") {
    return { ok: false, error: "unsupported_type" };
  }

  const buffer = Buffer.from(parsed.value.base64, "base64");
  if (buffer.byteLength > MAX_LOGO_BYTES) {
    return { ok: false, error: "too_large" };
  }

  const raster = await rasterizeImageBytes(buffer, parsed.value.mime);
  if (!raster.ok) {
    if (
      raster.error === "fetch_failed" ||
      raster.error === "upload_failed" ||
      raster.error === "conversion_failed"
    ) {
      return { ok: false, error: "conversion_failed" };
    }
    return { ok: false, error: raster.error };
  }

  return {
    ok: true,
    contentType: raster.contentType,
    dataUrl: `data:${raster.contentType};base64,${raster.buffer.toString("base64")}`,
  };
}
