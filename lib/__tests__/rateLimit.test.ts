import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.resetModules();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("allows requests under the limit with in-memory fallback", async () => {
    const { checkRateLimit, __resetRateLimitMemoryForTests } = await import("../rateLimit");
    __resetRateLimitMemoryForTests();

    expect(await checkRateLimit("test:a", 2, 60_000)).toBe(true);
    expect(await checkRateLimit("test:a", 2, 60_000)).toBe(true);
    expect(await checkRateLimit("test:a", 2, 60_000)).toBe(false);
  });

  it("uses separate buckets per key", async () => {
    const { checkRateLimit, __resetRateLimitMemoryForTests } = await import("../rateLimit");
    __resetRateLimitMemoryForTests();

    expect(await checkRateLimit("test:b", 1, 60_000)).toBe(true);
    expect(await checkRateLimit("test:c", 1, 60_000)).toBe(true);
    expect(await checkRateLimit("test:b", 1, 60_000)).toBe(false);
  });
});
