import { describe, it, expect } from "vitest";

import {
  DEFAULT_BRAND_ACCENT,
  WEMAAD_ACCENT,
  accentForBranding,
  isEmailSafeLogoSrc,
  isPdfSafeLogoSrc,
  isStoredLogoEmailServable,
  isValidHexColor,
  normalizeHexColor,
  parseLogoDataUrl,
  resolveBrandAccentColor,
  resolveEmailCompanyLogoUrl,
  MAX_LOGO_BYTES,
} from "../branding";
import { DEFAULT_PLAN_CONFIG } from "../plans";

function tinyPngDataUrl(): string {
  // 1×1 transparent PNG
  const b64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  return `data:image/png;base64,${b64}`;
}

describe("hex color validation", () => {
  it("accepts #RRGGBB", () => {
    expect(isValidHexColor("#0F766E")).toBe(true);
    expect(isValidHexColor("#1bd8eb")).toBe(true);
    expect(isValidHexColor("  #ABCDEF  ")).toBe(true);
  });

  it("rejects shorthand and invalid values", () => {
    expect(isValidHexColor("#0F7")).toBe(false);
    expect(isValidHexColor("0F766E")).toBe(false);
    expect(isValidHexColor("#GGHHII")).toBe(false);
    expect(isValidHexColor("")).toBe(false);
    expect(isValidHexColor("teal")).toBe(false);
  });

  it("normalizes to uppercase", () => {
    expect(normalizeHexColor("#0f766e")).toBe("#0F766E");
    expect(normalizeHexColor("bad")).toBeNull();
  });

  it("resolves empty/invalid to the default teal", () => {
    expect(resolveBrandAccentColor(null)).toBe(DEFAULT_BRAND_ACCENT);
    expect(resolveBrandAccentColor(undefined)).toBe(DEFAULT_BRAND_ACCENT);
    expect(resolveBrandAccentColor("")).toBe(DEFAULT_BRAND_ACCENT);
    expect(resolveBrandAccentColor("nope")).toBe(DEFAULT_BRAND_ACCENT);
    expect(resolveBrandAccentColor("#1bd8eb")).toBe("#1BD8EB");
  });

  it("uses product cyan when branding is gated off", () => {
    expect(accentForBranding(false, "#0F766E")).toBe(WEMAAD_ACCENT);
    expect(accentForBranding(true, null)).toBe(DEFAULT_BRAND_ACCENT);
    expect(accentForBranding(true, "#B91C1C")).toBe("#B91C1C");
  });
});

describe("logo validation", () => {
  it("parses a valid PNG data URL", () => {
    const result = parseLogoDataUrl(tinyPngDataUrl());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.mime).toBe("image/png");
      expect(result.value.byteLength).toBeGreaterThan(0);
      expect(result.value.byteLength).toBeLessThan(MAX_LOGO_BYTES);
    }
  });

  it("rejects empty and malformed payloads", () => {
    expect(parseLogoDataUrl("").ok).toBe(false);
    expect(parseLogoDataUrl("https://example.com/logo.png").ok).toBe(false);
    expect(parseLogoDataUrl("data:image/gif;base64,AAAA").ok).toBe(false);
    expect(parseLogoDataUrl("data:image/png;base64,!!!").ok).toBe(false);
  });

  it("rejects oversized logos", () => {
    const huge = `data:image/png;base64,${"A".repeat(Math.ceil((MAX_LOGO_BYTES * 4) / 3) + 16)}`;
    const result = parseLogoDataUrl(huge);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("too_large");
  });

  it("marks PNG/JPEG data URLs and raster http URLs as PDF-safe", () => {
    expect(isPdfSafeLogoSrc(tinyPngDataUrl())).toBe(true);
    expect(isPdfSafeLogoSrc("https://cdn.example/logo.png")).toBe(true);
    expect(isPdfSafeLogoSrc("https://cdn.example/logo.JPG")).toBe(true);
    expect(isPdfSafeLogoSrc("https://cdn.example/logo.webp")).toBe(false);
    expect(
      isPdfSafeLogoSrc(
        "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4="
      )
    ).toBe(false);
    expect(isPdfSafeLogoSrc(null)).toBe(false);
  });

  it("rejects data URIs and unsafe hosts for email logos", () => {
    expect(isEmailSafeLogoSrc(tinyPngDataUrl())).toBe(false);
    expect(
      isEmailSafeLogoSrc(
        "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4="
      )
    ).toBe(false);
    expect(isEmailSafeLogoSrc("/logo.png")).toBe(false);
    expect(isEmailSafeLogoSrc("http://cdn.example/logo.png")).toBe(false);
    expect(isEmailSafeLogoSrc("https://localhost/logo.png")).toBe(false);
    expect(
      isEmailSafeLogoSrc("https://invoice-wemaad.vercel.app/logo.png")
    ).toBe(false);
    expect(isEmailSafeLogoSrc("https://cdn.example/logo.svg")).toBe(false);
    expect(isEmailSafeLogoSrc("https://cdn.example/logo.webp")).toBe(false);
    expect(isEmailSafeLogoSrc(null)).toBe(false);
  });

  it("accepts absolute https PNG/JPEG for email logos", () => {
    expect(isEmailSafeLogoSrc("https://cdn.example/logo.png")).toBe(true);
    expect(isEmailSafeLogoSrc("https://cdn.example/logo.JPG")).toBe(true);
    expect(isEmailSafeLogoSrc("https://invoice.wemaad.net/email-mark.png")).toBe(
      true
    );
  });

  it("accepts signed /api/logo/[userId] URLs for email logos", () => {
    expect(
      isEmailSafeLogoSrc(
        "https://invoice.wemaad.net/api/logo/user-1?token=abc"
      )
    ).toBe(true);
    expect(
      isEmailSafeLogoSrc("http://127.0.0.1:3000/api/logo/user-1?token=abc")
    ).toBe(true);
    expect(
      isEmailSafeLogoSrc(
        "https://invoice-wemaad.vercel.app/api/logo/user-1?token=abc"
      )
    ).toBe(false);
  });

  it("marks raster data URLs as email-servable via the logo API", () => {
    expect(isStoredLogoEmailServable(tinyPngDataUrl())).toBe(true);
    expect(
      isStoredLogoEmailServable(
        "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4="
      )
    ).toBe(false);
    expect(isStoredLogoEmailServable(null)).toBe(false);
  });

  it("resolveEmailCompanyLogoUrl falls back when unsafe", () => {
    expect(resolveEmailCompanyLogoUrl(tinyPngDataUrl())).toBeUndefined();
    expect(resolveEmailCompanyLogoUrl("/relative.png")).toBeUndefined();
    expect(resolveEmailCompanyLogoUrl("https://cdn.example/logo.png")).toBe(
      "https://cdn.example/logo.png"
    );
  });
});

describe("customBranding plan gate", () => {
  it("unlocks at PRO and BUSINESS only", () => {
    expect(DEFAULT_PLAN_CONFIG.FREE.customBranding).toBe(false);
    expect(DEFAULT_PLAN_CONFIG.STARTER.customBranding).toBe(false);
    expect(DEFAULT_PLAN_CONFIG.PRO.customBranding).toBe(true);
    expect(DEFAULT_PLAN_CONFIG.BUSINESS.customBranding).toBe(true);
  });

  it("lists logo and brand accent in PRO marketing extras without coming soon", () => {
    const extras = DEFAULT_PLAN_CONFIG.PRO.extraFeatures;
    expect(extras.some((f) => /logo/i.test(f) && /brand/i.test(f))).toBe(true);
    expect(extras.some((f) => /logo/i.test(f) && /\(coming soon\)/i.test(f))).toBe(
      false
    );
  });
});
