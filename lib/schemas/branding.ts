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
 * Empty string means remove.
 */
export const companyLogoSchema = z.object({
  companyLogoUrl: z
    .string()
    .refine((v) => {
      if (v === "") return true;
      return parseLogoDataUrl(v).ok;
    }, "Invalid logo image"),
});

/** Accept data URLs or legacy http(s) URLs (or empty) on the profile form. */
export const companyLogoUrlFieldSchema = z.union([
  z.literal(""),
  z
    .string()
    .refine((v) => {
      if (v.startsWith("data:")) return parseLogoDataUrl(v).ok;
      try {
        const url = new URL(v);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    }, "Invalid logo URL"),
]);
