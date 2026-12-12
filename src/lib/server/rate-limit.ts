// Lightweight in-memory sliding-window rate limiter for API routes.
// Limits per-IP requests to mitigate brute-force login, signup spam, and public endpoint abuse.

type Bucket = { timestamps: number[] };

const g = globalThis as unknown as { __cmRateLimits?: Map<string, Bucket> };
const store = (g.__cmRateLimits ??= new Map<string, Bucket>());

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "unknown";
}

/**
 * Checks whether the request exceeds `limit` calls within `windowMs`.
 * Returns a 429 Response if rate-limited, or null if allowed.
 */
export function rateLimit(
  request: Request,
  bucketName: string,
  limit: number,
  windowMs: number,
): Response | null {
  const now = Date.now();
  const cutoff = now - windowMs;
  const key = `${bucketName}:${getClientIp(request)}`;

  // Opportunistic cleanup to keep memory bounded
  if (store.size > 5000) {
    for (const [k, b] of store) {
      b.timestamps = b.timestamps.filter((t) => t > cutoff);
      if (b.timestamps.length === 0) store.delete(k);
    }
  }

  const bucket = store.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return Response.json(
      { error: "Too many requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSec) },
      },
    );
  }

  bucket.timestamps.push(now);
  store.set(key, bucket);
  return null;
}
