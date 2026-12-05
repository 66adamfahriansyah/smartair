const buckets = new Map();

export function createRateLimiter({ windowMs = 60_000, maxRequests = 60, keyPrefix = 'global' } = {}) {
  return function rateLimiter(req, res, next) {
    const now = Date.now();
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp = (Array.isArray(forwarded) ? forwarded[0] : (forwarded || '')).split(',')[0].trim()
      || req.ip
      || req.socket?.remoteAddress
      || 'unknown';
    const key = `${keyPrefix}:${clientIp}`;

    // Periodic cleanup of expired buckets to keep memory bounded
    if (buckets.size > 2000) {
      for (const [entryKey, entryVal] of buckets.entries()) {
        if (entryVal.resetAt <= now) {
          buckets.delete(entryKey);
        }
      }
    }

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, maxRequests - bucket.count);
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > maxRequests) {
      return res.status(429).json({
        status: 'error',
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Terlalu banyak permintaan dalam rentang waktu singkat. Silakan coba lagi sebentar.',
      });
    }

    return next();
  };
}
