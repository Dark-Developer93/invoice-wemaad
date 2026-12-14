import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import crypto from "crypto";

vi.mock("@/lib/env", () => ({
  env: {
    AUTH_SECRET: "a".repeat(32),
    NEXT_PUBLIC_APP_URL: "https://example.com",
  },
}));

delete process.env.VERCEL_URL;
delete process.env.AUTH_URL;
delete process.env.NEXTAUTH_URL;
process.env.NEXT_PUBLIC_APP_URL = "https://example.com";

import {
  createCompanyLogoToken,
  getBaseUrl,
  getCompanyLogoEmailUrl,
  getEmailAssetBaseUrl,
  getEmailBrandLogoUrl,
  getInvoiceUrl,
  resolveInvoiceEmailCompanyLogoUrl,
  verifyCompanyLogoToken,
  verifyInvoiceToken,
  EMAIL_BRAND_LOGO_PATH,
  INVOICE_SHARE_TTL_SECONDS,
} from "../urls";

const AUTH_SECRET = "a".repeat(32);

function legacyToken(invoiceId: string): string {
  return crypto.createHmac("sha256", AUTH_SECRET).update(invoiceId).digest("hex");
}

describe("getBaseUrl", () => {
  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_URL = "https://example.com";
    delete process.env.AUTH_URL;
    delete process.env.NEXTAUTH_URL;
    delete process.env.VERCEL_URL;
    delete process.env.VERCEL_ENV;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  });

  it("in production prefers NEXT_PUBLIC_APP_URL over VERCEL_URL", () => {
    process.env.VERCEL_ENV = "production";
    process.env.VERCEL_URL = "invoice-wemaad-abc123.vercel.app";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "invoice.wemaad.net";
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
    expect(getBaseUrl()).toBe("https://invoice.wemaad.net");
  });

  it("in production falls back to VERCEL_PROJECT_PRODUCTION_URL", () => {
    process.env.VERCEL_ENV = "production";
    process.env.VERCEL_URL = "invoice-wemaad-abc123.vercel.app";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "invoice.wemaad.net";
    delete process.env.NEXT_PUBLIC_APP_URL;
    expect(getBaseUrl()).toBe("https://invoice.wemaad.net");
  });

  it("in preview uses VERCEL_URL so the deployment links to itself", () => {
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL = "invoice-wemaad-git-feat.vercel.app";
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
    expect(getBaseUrl()).toBe("https://invoice-wemaad-git-feat.vercel.app");
  });

  it("locally falls back to AUTH_URL when NEXT_PUBLIC_APP_URL is unset", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.VERCEL_ENV;
    process.env.AUTH_URL = "https://auth.example.com";
    expect(getBaseUrl()).toBe("https://auth.example.com");
  });
});

describe("getEmailAssetBaseUrl / getEmailBrandLogoUrl", () => {
  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_URL = "https://example.com";
    delete process.env.AUTH_URL;
    delete process.env.NEXTAUTH_URL;
    delete process.env.VERCEL_URL;
    delete process.env.VERCEL_ENV;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  });

  it("prefers NEXT_PUBLIC_APP_URL even on preview (avoids vercel.app 308)", () => {
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL = "invoice-wemaad-git-feat.vercel.app";
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
    expect(getEmailAssetBaseUrl()).toBe("https://invoice.wemaad.net");
    expect(getBaseUrl()).toBe("https://invoice-wemaad-git-feat.vercel.app");
  });

  it("builds an absolute PNG brand mark URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
    expect(EMAIL_BRAND_LOGO_PATH).toBe("/email-mark.png");
    expect(getEmailBrandLogoUrl()).toBe(
      "https://invoice.wemaad.net/email-mark.png"
    );
  });

  it("falls back to getBaseUrl when NEXT_PUBLIC_APP_URL is unset", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.VERCEL_ENV;
    process.env.AUTH_URL = "https://auth.example.com";
    expect(getEmailAssetBaseUrl()).toBe("https://auth.example.com");
    expect(getEmailBrandLogoUrl()).toBe(
      "https://auth.example.com/email-mark.png"
    );
  });
});

describe("company logo email URLs", () => {
  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_URL = "https://example.com";
  });

  it("mints and verifies a non-expiring logo token", () => {
    const token = createCompanyLogoToken("user-42");
    expect(verifyCompanyLogoToken("user-42", token)).toBe(true);
    expect(verifyCompanyLogoToken("user-OTHER", token)).toBe(false);
    expect(verifyCompanyLogoToken("user-42", "")).toBe(false);
    expect(verifyCompanyLogoToken("user-42", "not-hex!!!")).toBe(false);
  });

  it("builds an absolute signed /api/logo URL on NEXT_PUBLIC_APP_URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
    const url = getCompanyLogoEmailUrl("user-42", "data:image/png;base64,AAA");
    const parsed = new URL(url);
    expect(parsed.origin).toBe("https://invoice.wemaad.net");
    expect(parsed.pathname).toBe("/api/logo/user-42");
    expect(parsed.searchParams.get("token")).toBe(
      createCompanyLogoToken("user-42")
    );
    expect(parsed.searchParams.get("v")).toHaveLength(12);
  });

  it("resolveInvoiceEmailCompanyLogoUrl wraps data URIs and keeps legacy https", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://invoice.wemaad.net";
    const tiny =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    const wrapped = resolveInvoiceEmailCompanyLogoUrl("user-7", tiny);
    expect(wrapped).toContain("https://invoice.wemaad.net/api/logo/user-7");
    expect(wrapped).toContain(`token=${createCompanyLogoToken("user-7")}`);

    expect(
      resolveInvoiceEmailCompanyLogoUrl(
        "user-7",
        "https://cdn.example/brand/logo.png"
      )
    ).toBe("https://cdn.example/brand/logo.png");

    expect(
      resolveInvoiceEmailCompanyLogoUrl(
        "user-7",
        "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4="
      )
    ).toBeUndefined();

    expect(resolveInvoiceEmailCompanyLogoUrl("user-7", null)).toBeUndefined();
  });
});

describe("getInvoiceUrl", () => {
  it("includes the invoiceId in the public share path", () => {
    const url = getInvoiceUrl("invoice-123");
    expect(url).toContain("/invoice/invoice-123");
  });

  it("appends an expiring token query parameter", () => {
    const url = getInvoiceUrl("invoice-123");
    expect(url).toMatch(/\?token=\d+\.[0-9a-f]+/);
  });

  it("uses NEXT_PUBLIC_APP_URL as the base", () => {
    const url = getInvoiceUrl("invoice-abc");
    expect(url).toMatch(/^https:\/\/example\.com/);
  });

  it("produces different tokens for different invoiceIds", () => {
    const url1 = getInvoiceUrl("inv-1");
    const url2 = getInvoiceUrl("inv-2");
    const token1 = new URL(url1).searchParams.get("token");
    const token2 = new URL(url2).searchParams.get("token");
    expect(token1).not.toBe(token2);
  });
});

describe("verifyInvoiceToken", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-01T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("accepts a token generated by getInvoiceUrl", () => {
    const url = getInvoiceUrl("invoice-xyz");
    const token = new URL(url).searchParams.get("token")!;
    expect(verifyInvoiceToken("invoice-xyz", token)).toEqual({ valid: true });
  });

  it("rejects a token generated for a different invoiceId", () => {
    const url = getInvoiceUrl("invoice-xyz");
    const token = new URL(url).searchParams.get("token")!;
    expect(verifyInvoiceToken("invoice-OTHER", token)).toEqual({
      valid: false,
      reason: "invalid",
    });
  });

  it("rejects a tampered token", () => {
    const url = getInvoiceUrl("invoice-xyz");
    const token = new URL(url).searchParams.get("token")!;
    const [exp, sig] = token.split(".");
    const tampered = `${exp}.${sig.slice(0, -4)}0000`;
    expect(verifyInvoiceToken("invoice-xyz", tampered)).toEqual({
      valid: false,
      reason: "invalid",
    });
  });

  it("rejects an empty string token", () => {
    expect(verifyInvoiceToken("invoice-xyz", "")).toEqual({
      valid: false,
      reason: "invalid",
    });
  });

  it("rejects legacy non-expiring tokens", () => {
    expect(verifyInvoiceToken("invoice-xyz", legacyToken("invoice-xyz"))).toEqual({
      valid: false,
      reason: "invalid",
    });
  });

  it("rejects an expired token and reports reason expired", () => {
    const url = getInvoiceUrl("invoice-xyz", 60);
    const token = new URL(url).searchParams.get("token")!;

    vi.setSystemTime(new Date("2026-06-01T12:05:00Z"));

    expect(verifyInvoiceToken("invoice-xyz", token)).toEqual({
      valid: false,
      reason: "expired",
    });
  });

  it("default TTL is about 30 days", () => {
    expect(INVOICE_SHARE_TTL_SECONDS).toBe(30 * 24 * 60 * 60);
    const url = getInvoiceUrl("invoice-ttl");
    const token = new URL(url).searchParams.get("token")!;
    const exp = Number(token.split(".")[0]);
    const now = Math.floor(Date.now() / 1000);
    expect(exp - now).toBe(INVOICE_SHARE_TTL_SECONDS);
  });
});
