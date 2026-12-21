/**
 * Minimal in-memory rate limiter (per isolate).
 *
 * Honest limits: counters live in one Worker isolate, so the effective limit
 * across many isolates can be higher, and counts reset on cold starts. That
 * is acceptable for a single-admin login endpoint on the free tier.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    // Opportunistic cleanup to keep the map small.
    if (buckets.size > 1000) {
      for (const [k, b] of buckets) {
        if (b.resetAt <= now) buckets.delete(k);
      }
    }
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export function rateLimitKey(prefix: string, request: Request): string {
  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  return `${prefix}:${ip}`;
}
