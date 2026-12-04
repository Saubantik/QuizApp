import Redis from "ioredis";

interface Bucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, Bucket>();

let redisClient: Redis | null = null;
let redisUnavailable = false;

function getRedisClient(): Redis | null {
  if (!process.env.REDIS_URL || redisUnavailable) return null;
  if (!redisClient) {
    redisClient = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 1500,
    });
    redisClient.on("error", () => {
      redisUnavailable = true;
    });
  }
  return redisClient;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  backend: "redis" | "memory";
}

function checkMemoryRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const existing = memoryBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    memoryBuckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      resetAt,
      backend: "memory",
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
      backend: "memory",
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    resetAt: existing.resetAt,
    backend: "memory",
  };
}

/**
 * Distributed Redis rate limiter (INCR + PEXPIRE) when REDIS_URL is configured,
 * with automatic fallback to an in-memory store for single-node local setups.
 */
export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  const client = getRedisClient();
  if (client) {
    try {
      const redisKey = `quizapp:rl:${key}`;
      const count = await client.incr(redisKey);
      if (count === 1) {
        await client.pexpire(redisKey, windowMs);
      }
      const ttl = await client.pttl(redisKey);
      const resetAt = Date.now() + Math.max(0, ttl);
      return {
        allowed: count <= maxRequests,
        remaining: Math.max(0, maxRequests - count),
        resetAt,
        backend: "redis",
      };
    } catch {
      redisUnavailable = true;
    }
  }

  return checkMemoryRateLimit(key, maxRequests, windowMs);
}
