type Bucket = { count: number; resetAt: number };

const globalStore = globalThis as unknown as {
  __tickdoneRateLimit?: Map<string, Bucket>;
};

const buckets =
  globalStore.__tickdoneRateLimit ?? new Map<string, Bucket>();
globalStore.__tickdoneRateLimit = buckets;

export function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (bucket.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }

  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
