import { z } from "zod";

import {
  isValidHexColor,
  normalizeHexColor,
  parseLogoDataUrl,
} from "@/lib/branding";

/** Brand accent color form field — empty string resets to default (null in DB). */
export const brandAccentColorSchema = z.object({
  brandAccentColor: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || isValidHexColor(v),
      "Accent color must be a hex value like #0F766E"
    )
    .transform((v) => (v === "" ? null : normalizeHexColor(v))),
});

/**
 * Logo upload payload — client sends a data URL after reading the file.
 * Server rasterizes and re-hosts to Vercel Blob. Empty string means remove.
 * SVG is rejected (parse may succeed but normalize/rehost fails).
 */
export const companyLogoSchema = z.object({
  companyLogoUrl: z
    .string()
    .refine((v) => {
      if (v === "") return true;
      const parsed = parseLogoDataUrl(v);
      if (!parsed.ok) return false;
      return parsed.value.mime !== "image/svg+xml";
    }, "Invalid logo image (PNG, JPG, or WebP)"),
});

/**
 * Legacy field schema (onboarding/profile). Prefer BrandingPanel uploads.
 * External http(s) URLs are accepted here then re-hosted server-side.
 */
export const companyLogoUrlFieldSchema = z.union([
  z.literal(""),
  z
    .string()
    .refine((v) => {
      if (v.startsWith("data:")) {
        const parsed = parseLogoDataUrl(v);
        return parsed.ok && parsed.value.mime !== "image/svg+xml";
      }
      try {
        const url = new URL(v);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    }, "Invalid logo URL"),
]);
