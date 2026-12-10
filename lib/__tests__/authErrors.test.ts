import { describe, expect, it } from "vitest";

import {
  authErrorPrimaryHref,
  normalizeAuthErrorCode,
} from "@/lib/authErrors";

describe("normalizeAuthErrorCode", () => {
  it("maps known NextAuth error codes", () => {
    expect(normalizeAuthErrorCode("Verification")).toBe("Verification");
    expect(normalizeAuthErrorCode("Configuration")).toBe("Configuration");
    expect(normalizeAuthErrorCode("AccessDenied")).toBe("AccessDenied");
  });

  it("falls back to Default for unknown or missing codes", () => {
    expect(normalizeAuthErrorCode(undefined)).toBe("Default");
    expect(normalizeAuthErrorCode(null)).toBe("Default");
    expect(normalizeAuthErrorCode("OAuthCallback")).toBe("Default");
  });
});

describe("authErrorPrimaryHref", () => {
  it("sends configuration errors home and others to login", () => {
    expect(authErrorPrimaryHref("Configuration")).toBe("/");
    expect(authErrorPrimaryHref("Verification")).toBe("/login");
    expect(authErrorPrimaryHref("AccessDenied")).toBe("/login");
    expect(authErrorPrimaryHref("Default")).toBe("/login");
  });
});
