import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/env", () => ({
  env: {
    AUTH_SECRET: "a".repeat(32),
  },
}));

import {
  createActionToken,
  verifyActionToken,
  PAYMENT_CLAIM_TTL_SECONDS,
} from "../actionTokens";

describe("payment claim action tokens", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-01T12:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("accepts a freshly created payment_claim token", () => {
    const token = createActionToken("inv-1", "payment_claim");
    expect(verifyActionToken("inv-1", "payment_claim", token)).toEqual({
      valid: true,
    });
  });

  it("rejects a token for a different invoice", () => {
    const token = createActionToken("inv-1", "payment_claim");
    expect(verifyActionToken("inv-OTHER", "payment_claim", token)).toEqual({
      valid: false,
      reason: "invalid",
    });
  });

  it("rejects an expired token", () => {
    const token = createActionToken("inv-1", "payment_claim", 60);
    vi.setSystemTime(new Date("2026-06-01T12:05:00Z"));
    expect(verifyActionToken("inv-1", "payment_claim", token)).toEqual({
      valid: false,
      reason: "expired",
    });
  });

  it("uses the default TTL", () => {
    expect(PAYMENT_CLAIM_TTL_SECONDS).toBeGreaterThan(0);
  });
});
