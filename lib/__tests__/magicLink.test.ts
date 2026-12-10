import { describe, expect, it } from "vitest";

import {
  MAGIC_LINK_CALLBACK_PATH,
  MAGIC_LINK_LANDING_PATH,
  buildAuthCallbackUrl,
  parseMagicLinkParams,
  toMagicLinkLandingUrl,
} from "@/lib/magicLink";

const AUTH_CALLBACK =
  "https://invoice-wemaad.vercel.app/api/auth/callback/nodemailer?callbackUrl=https%3A%2F%2Finvoice-wemaad.vercel.app%2Fdashboard&token=abc123token&email=user%40example.com";

describe("toMagicLinkLandingUrl", () => {
  it("rewrites the Auth.js callback to /auth/verify without consuming the token path", () => {
    const landing = toMagicLinkLandingUrl(AUTH_CALLBACK);
    const url = new URL(landing);

    expect(url.origin).toBe("https://invoice-wemaad.vercel.app");
    expect(url.pathname).toBe(MAGIC_LINK_LANDING_PATH);
    expect(url.pathname).not.toContain("/api/auth/callback");
    expect(url.searchParams.get("token")).toBe("abc123token");
    expect(url.searchParams.get("email")).toBe("user@example.com");
    expect(url.searchParams.get("callbackUrl")).toBe(
      "https://invoice-wemaad.vercel.app/dashboard"
    );
  });

  it("rejects non-callback URLs", () => {
    expect(() =>
      toMagicLinkLandingUrl("https://invoice-wemaad.vercel.app/login")
    ).toThrow(/Nodemailer callback/);
  });
});

describe("parseMagicLinkParams", () => {
  it("parses landing-page search params", () => {
    const params = parseMagicLinkParams(
      new URL(toMagicLinkLandingUrl(AUTH_CALLBACK)).searchParams
    );
    expect(params).toEqual({
      token: "abc123token",
      email: "user@example.com",
      callbackUrl: "https://invoice-wemaad.vercel.app/dashboard",
    });
  });

  it("returns null when token or email is missing (GET of empty landing is safe)", () => {
    expect(parseMagicLinkParams(new URLSearchParams("email=a@b.com"))).toBeNull();
    expect(parseMagicLinkParams(new URLSearchParams("token=x"))).toBeNull();
  });

  it("rejects unsafe callbackUrl values", () => {
    expect(
      parseMagicLinkParams(
        new URLSearchParams({
          token: "t",
          email: "a@b.com",
          callbackUrl: "javascript:alert(1)",
        })
      )
    ).toBeNull();
  });

  it("accepts relative callbackUrl paths", () => {
    expect(
      parseMagicLinkParams({
        token: "t",
        email: "a@b.com",
        callbackUrl: "/dashboard",
      })
    ).toEqual({
      token: "t",
      email: "a@b.com",
      callbackUrl: "/dashboard",
    });
  });
});

describe("buildAuthCallbackUrl", () => {
  it("rebuilds the Auth.js callback path used only after deliberate Sign-in submit", () => {
    const path = buildAuthCallbackUrl("https://invoice-wemaad.vercel.app", {
      token: "abc123token",
      email: "user@example.com",
      callbackUrl: "https://invoice-wemaad.vercel.app/dashboard",
    });

    expect(path.startsWith(MAGIC_LINK_CALLBACK_PATH)).toBe(true);
    const url = new URL(path, "https://invoice-wemaad.vercel.app");
    expect(url.searchParams.get("token")).toBe("abc123token");
    expect(url.searchParams.get("email")).toBe("user@example.com");
    expect(url.searchParams.get("callbackUrl")).toBe(
      "https://invoice-wemaad.vercel.app/dashboard"
    );
  });

  it("round-trips through the landing URL rewrite", () => {
    const landing = toMagicLinkLandingUrl(AUTH_CALLBACK);
    const params = parseMagicLinkParams(new URL(landing).searchParams);
    expect(params).not.toBeNull();
    const rebuilt = buildAuthCallbackUrl(
      "https://invoice-wemaad.vercel.app",
      params!
    );
    const rebuiltUrl = new URL(rebuilt, "https://invoice-wemaad.vercel.app");
    const original = new URL(AUTH_CALLBACK);
    expect(rebuiltUrl.pathname).toBe(original.pathname);
    expect(rebuiltUrl.searchParams.get("token")).toBe(
      original.searchParams.get("token")
    );
    expect(rebuiltUrl.searchParams.get("email")).toBe(
      original.searchParams.get("email")
    );
    expect(rebuiltUrl.searchParams.get("callbackUrl")).toBe(
      original.searchParams.get("callbackUrl")
    );
  });
});

describe("scanner-safe contract", () => {
  it("keeps token params on a non-consuming landing path for email GET prefetch", () => {
    const emailed = toMagicLinkLandingUrl(AUTH_CALLBACK);
    expect(emailed).toContain("/auth/verify?");
    expect(emailed).not.toContain("/api/auth/callback/nodemailer");
  });
});
