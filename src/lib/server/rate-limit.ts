import "server-only";

import { ApiError } from "./api";
import { getClientIp } from "./admin-access";

/**
 * Best-effort in-memory limiter (per server instance). On serverless hosting
 * each instance has its own counters, so treat this as a speed bump and put a
 * shared limiter (Upstash/Redis, Vercel WAF) in front for real protection.
 */
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(req: Request, bucket: string, limit = 8, windowMs = 60_000) {
  const key = `${bucket}:${getClientIp(req.headers)}`;
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt < now) hits.delete(k);
    return;
  }

  entry.count += 1;
  if (entry.count > limit) throw new ApiError(429, "Too many requests. Please try again shortly.");
}
