import { Redis } from "@upstash/redis";
import { getEnv } from "@/lib/env";

// Shared across serverless instances when UPSTASH_REDIS_REST_URL +
// UPSTASH_REDIS_REST_TOKEN are set; otherwise falls back to in-memory
// (per-instance, lost on cold start) so local/dev keeps working without
// Redis. Still best-effort against casual abuse, not a hard guarantee when
// falling back to memory.

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

let redisClient: Redis | null | undefined;

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;

  const env = getEnv();
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    redisClient = new Redis({
      url: env.UPSTASH_REDIS_REST_URL,
      token: env.UPSTASH_REDIS_REST_TOKEN,
    });
  } else {
    redisClient = null;
  }
  return redisClient;
}

function checkMemoryRateLimit(key: string, limit: number, windowMs: number): boolean {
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

/** Returns true when the request is allowed, false when rate-limited. */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<boolean> {
  const redis = getRedis();
  if (!redis) {
    return checkMemoryRateLimit(key, limit, windowMs);
  }

  try {
    const redisKey = `ratelimit:${key}`;
    const count = await redis.incr(redisKey);
    if (count === 1) {
      await redis.pexpire(redisKey, windowMs);
    }
    return count <= limit;
  } catch (error) {
    console.error("[rateLimit] Redis error, falling back to memory:", error);
    return checkMemoryRateLimit(key, limit, windowMs);
  }
}

/** Test helper — clears in-memory buckets and the cached Redis client. */
export function __resetRateLimitForTests(): void {
  memoryBuckets.clear();
  redisClient = undefined;
}
