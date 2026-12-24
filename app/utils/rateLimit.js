// Per-process limiter. On serverless hosts each instance counts separately, so
// this slows abuse down; it is not a hard global quota.
const buckets = new Map();
const MAX_BUCKETS = 5000;

export function clientIp(headers) {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0].trim();
  return (forwarded || headers.get('x-real-ip') || 'unknown').replace(/^::ffff:/, '');
}

export function rateLimit(key, limit, windowMs = 60_000, now = Date.now()) {
  let bucket = buckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    if (buckets.size >= MAX_BUCKETS) {
      for (const [k, b] of buckets) if (now >= b.resetAt) buckets.delete(k);
      if (buckets.size >= MAX_BUCKETS) buckets.delete(buckets.keys().next().value);
    }
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  return { ok: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count), resetAt: bucket.resetAt };
}
