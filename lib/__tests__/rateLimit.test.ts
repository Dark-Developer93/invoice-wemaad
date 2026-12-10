import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockIncr = vi.fn();
const mockPexpire = vi.fn();

vi.mock("@upstash/redis", () => ({
  Redis: class {
    incr = mockIncr;
    pexpire = mockPexpire;
  },
}));

vi.mock("@/lib/env", () => ({
  getEnv: vi.fn(),
}));

import { getEnv } from "@/lib/env";
import { checkRateLimit, __resetRateLimitForTests } from "../rateLimit";

const mockGetEnv = vi.mocked(getEnv);

beforeEach(() => {
  vi.clearAllMocks();
  __resetRateLimitForTests();
});

afterEach(() => {
  __resetRateLimitForTests();
});

describe("checkRateLimit (in-memory fallback)", () => {
  beforeEach(() => {
    mockGetEnv.mockReturnValue({} as ReturnType<typeof getEnv>);
  });

  it("allows requests under the limit", async () => {
    expect(await checkRateLimit("mem:a", 2, 60_000)).toBe(true);
    expect(await checkRateLimit("mem:a", 2, 60_000)).toBe(true);
  });

  it("blocks once the limit is reached", async () => {
    await checkRateLimit("mem:b", 1, 60_000);
    expect(await checkRateLimit("mem:b", 1, 60_000)).toBe(false);
  });
});

describe("checkRateLimit (Upstash Redis)", () => {
  beforeEach(() => {
    mockGetEnv.mockReturnValue({
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "token",
    } as ReturnType<typeof getEnv>);
  });

  it("uses Redis incr/pexpire when configured", async () => {
    mockIncr.mockResolvedValueOnce(1);
    mockPexpire.mockResolvedValueOnce(1);

    expect(await checkRateLimit("redis:a", 5, 1000)).toBe(true);
    expect(mockIncr).toHaveBeenCalledWith("ratelimit:redis:a");
    expect(mockPexpire).toHaveBeenCalledWith("ratelimit:redis:a", 1000);
  });

  it("returns false when Redis count exceeds the limit", async () => {
    mockIncr.mockResolvedValueOnce(6);

    expect(await checkRateLimit("redis:b", 5, 1000)).toBe(false);
    expect(mockPexpire).not.toHaveBeenCalled();
  });

  it("falls back to memory when Redis throws", async () => {
    mockIncr.mockRejectedValueOnce(new Error("network"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await checkRateLimit("redis:fallback", 1, 60_000)).toBe(true);
    expect(await checkRateLimit("redis:fallback", 1, 60_000)).toBe(false);
  });
});
