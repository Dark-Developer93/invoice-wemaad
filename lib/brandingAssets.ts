import "server-only";

import { del, put } from "@vercel/blob";

import {
  isVercelBlobPublicUrl,
  MAX_LOGO_BYTES,
  parseLogoDataUrl,
  type BrandingAssetError,
} from "@/lib/branding";
import { env } from "@/lib/env";

export type BrandingAssetKind = "logo" | "stamp";

export type RasterContentType = "image/png" | "image/jpeg";

export type RasterizeResult =
  | {
      ok: true;
      buffer: Buffer;
      contentType: RasterContentType;
      extension: "png" | "jpg";
    }
  | { ok: false; error: BrandingAssetError };

const FETCH_TIMEOUT_MS = 15_000;

export { isVercelBlobPublicUrl };

function requireBlobToken(): string {
  const token = env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    throw new Error(
      "BLOB_READ_WRITE_TOKEN is not configured. Create a Vercel Blob store and set the token."
    );
  }
  return token;
}

/**
 * Convert raw image bytes to PNG or JPEG for email/PDF safety.
 * Rejects SVG; converts WebP/AVIF (and other sharp-readable formats) to PNG.
 */
export async function rasterizeImageBytes(
  input: Buffer,
  mimeHint?: string | null
): Promise<RasterizeResult> {
  if (!input.length) return { ok: false, error: "empty" };
  if (input.byteLength > MAX_LOGO_BYTES) return { ok: false, error: "too_large" };

  const hint = (mimeHint ?? "").toLowerCase();
  if (hint.includes("svg")) return { ok: false, error: "unsupported_type" };

  if (hint === "image/png" || hint === "image/jpeg" || hint === "image/jpg") {
    return {
      ok: true,
      buffer: input,
      contentType: hint.includes("jpeg") || hint.includes("jpg")
        ? "image/jpeg"
        : "image/png",
      extension: hint.includes("jpeg") || hint.includes("jpg") ? "jpg" : "png",
    };
  }

  try {
    const sharp = (await import("sharp")).default;
    const image = sharp(input, { failOn: "none" });
    const meta = await image.metadata();
    if (meta.format === "svg") {
      return { ok: false, error: "unsupported_type" };
    }

    if (meta.format === "jpeg") {
      const jpeg = await image.jpeg({ quality: 90 }).toBuffer();
      if (jpeg.byteLength > MAX_LOGO_BYTES) {
        return { ok: false, error: "too_large" };
      }
      return {
        ok: true,
        buffer: jpeg,
        contentType: "image/jpeg",
        extension: "jpg",
      };
    }

    const png = await image.png().toBuffer();
    if (png.byteLength > MAX_LOGO_BYTES) {
      return { ok: false, error: "too_large" };
    }
    return {
      ok: true,
      buffer: png,
      contentType: "image/png",
      extension: "png",
    };
  } catch {
    return { ok: false, error: "conversion_failed" };
  }
}

/**
 * Load bytes from a data: URL or remote http(s) URL (one-shot fetch).
 */
export async function loadBrandingSourceBytes(
  source: string
): Promise<RasterizeResult & { mimeHint?: string }> {
  const trimmed = source.trim();
  if (!trimmed) return { ok: false, error: "empty" };

  if (trimmed.startsWith("data:")) {
    const parsed = parseLogoDataUrl(trimmed);
    if (!parsed.ok) return parsed;
    if (parsed.value.mime === "image/svg+xml") {
      return { ok: false, error: "unsupported_type" };
    }
    const buffer = Buffer.from(parsed.value.base64, "base64");
    const raster = await rasterizeImageBytes(buffer, parsed.value.mime);
    return raster;
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, error: "invalid_format" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "invalid_format" };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        Accept: "image/*,*/*;q=0.8",
        "User-Agent": "WeMaAdInvoiceBrandingRehost/1.0",
      },
    });
    clearTimeout(timer);

    if (!res.ok) return { ok: false, error: "fetch_failed" };

    const mime = (res.headers.get("content-type") ?? "")
      .split(";")[0]
      ?.trim()
      .toLowerCase();
    if (mime.includes("svg")) return { ok: false, error: "unsupported_type" };

    const contentLength = Number(res.headers.get("content-length") ?? "0");
    if (contentLength > MAX_LOGO_BYTES) {
      return { ok: false, error: "too_large" };
    }

    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_LOGO_BYTES) {
      return { ok: false, error: "too_large" };
    }

    return rasterizeImageBytes(Buffer.from(arrayBuffer), mime || null);
  } catch {
    return { ok: false, error: "fetch_failed" };
  }
}

export async function uploadBrandingRaster(opts: {
  userId: string;
  kind: BrandingAssetKind;
  buffer: Buffer;
  contentType: RasterContentType;
  extension: "png" | "jpg";
}): Promise<{ ok: true; url: string } | { ok: false; error: "upload_failed" }> {
  try {
    const token = requireBlobToken();
    const pathname = `branding/${opts.userId}/${opts.kind}.${opts.extension}`;
    const blob = await put(pathname, opts.buffer, {
      access: "public",
      addRandomSuffix: true,
      contentType: opts.contentType,
      token,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return { ok: true, url: blob.url };
  } catch (error) {
    console.error("[brandingAssets.upload]", error);
    return { ok: false, error: "upload_failed" };
  }
}

/** Best-effort delete when replacing/removing an owned Blob object. */
export async function deleteOwnedBlobUrl(
  url: string | null | undefined
): Promise<void> {
  if (!url || !isVercelBlobPublicUrl(url)) return;
  try {
    const token = env.BLOB_READ_WRITE_TOKEN;
    if (!token) return;
    await del(url, { token });
  } catch (error) {
    console.error("[brandingAssets.delete]", error);
  }
}

/**
 * Re-host a data: URI or external URL as a public Vercel Blob PNG/JPEG.
 * Already-owned Blob URLs are returned unchanged (idempotent).
 */
export async function rehostBrandingSource(opts: {
  userId: string;
  kind: BrandingAssetKind;
  source: string;
  previousUrl?: string | null;
}): Promise<
  | { ok: true; url: string; skipped: boolean }
  | { ok: false; error: BrandingAssetError }
> {
  const trimmed = opts.source.trim();
  if (!trimmed) return { ok: false, error: "empty" };

  if (isVercelBlobPublicUrl(trimmed)) {
    return { ok: true, url: trimmed, skipped: true };
  }

  const loaded = await loadBrandingSourceBytes(trimmed);
  if (!loaded.ok) return loaded;

  const uploaded = await uploadBrandingRaster({
    userId: opts.userId,
    kind: opts.kind,
    buffer: loaded.buffer,
    contentType: loaded.contentType,
    extension: loaded.extension,
  });
  if (!uploaded.ok) return uploaded;

  if (
    opts.previousUrl &&
    opts.previousUrl !== uploaded.url &&
    isVercelBlobPublicUrl(opts.previousUrl)
  ) {
    await deleteOwnedBlobUrl(opts.previousUrl);
  }

  return { ok: true, url: uploaded.url, skipped: false };
}

export type RehostPlanRow = {
  userId: string;
  field: "companyLogoUrl" | "stampsUrl";
  current: string;
  action: "rehost" | "skip_owned" | "skip_unsupported";
  reason: string;
};

/** Pure planning helper for the backfill script / unit tests. */
export function planBrandingRehost(opts: {
  userId: string;
  field: "companyLogoUrl" | "stampsUrl";
  current: string | null | undefined;
}): RehostPlanRow | null {
  if (!opts.current?.trim()) return null;
  const current = opts.current.trim();
  if (isVercelBlobPublicUrl(current)) {
    return {
      userId: opts.userId,
      field: opts.field,
      current,
      action: "skip_owned",
      reason: "already a Vercel Blob URL",
    };
  }
  if (current.startsWith("data:image/svg")) {
    return {
      userId: opts.userId,
      field: opts.field,
      current: current.slice(0, 64) + "…",
      action: "skip_unsupported",
      reason: "SVG cannot be used in email/PDF",
    };
  }
  return {
    userId: opts.userId,
    field: opts.field,
    current: current.startsWith("data:")
      ? `data:…(${current.length} chars)`
      : current,
    action: "rehost",
    reason: current.startsWith("data:")
      ? "stored data URI → Blob PNG/JPEG"
      : "external hotlink → Blob PNG/JPEG",
  };
}
