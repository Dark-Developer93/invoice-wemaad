import { Redis } from "@upstash/redis";

// Shared rate limiting with optional Upstash Redis. When
// UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are unset, falls back to
// the previous in-memory buckets (per-instance, best-effort).

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

let redisClient: Redis | null | undefined;

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    redisClient = new Redis({ url, token });
  } else {
    redisClient = null;
  }
  return redisClient;
}

function checkRateLimitMemory(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = memoryBuckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (bucket.count >= limit) {
    return false;
  }

  bucket.count++;
  return true;
}

/**
 * Returns true if the request is allowed, false if rate-limited.
 * Uses Upstash Redis when configured; otherwise in-memory fallback.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<boolean> {
  const redis = getRedis();
  if (!redis) {
    return checkRateLimitMemory(key, limit, windowMs);
  }

  try {
    const redisKey = `ratelimit:${key}`;
    const count = await redis.incr(redisKey);
    if (count === 1) {
      await redis.pexpire(redisKey, windowMs);
    }
    return count <= limit;
  } catch (error) {
    console.error("[rateLimit] Redis error; falling back to memory:", error);
    return checkRateLimitMemory(key, limit, windowMs);
  }
}

/** Test helper — clears in-memory buckets between tests. */
export function __resetRateLimitMemoryForTests(): void {
  memoryBuckets.clear();
  redisClient = undefined;
}
