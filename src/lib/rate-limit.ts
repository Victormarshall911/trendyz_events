/** Simple sliding-window in-memory rate limiter for API route protection. */

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
  nowMs?: number;
}): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = params.nowMs ?? Date.now();
  const cutoff = now - params.windowMs;
  const existing = buckets.get(params.key)?.timestamps ?? [];
  const valid = existing.filter((ts) => ts > cutoff);

  if (valid.length >= params.limit) {
    const oldest = valid[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + params.windowMs - now) / 1000));
    buckets.set(params.key, { timestamps: valid });
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  valid.push(now);
  buckets.set(params.key, { timestamps: valid });

  // Opportunistic cleanup to keep map small
  if (buckets.size > 2000) {
    for (const [k, b] of buckets.entries()) {
      if (b.timestamps.every((t) => t <= cutoff)) {
        buckets.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, params.limit - valid.length),
    retryAfterSeconds: 0,
  };
}

export function getClientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return headers.get("x-real-ip")?.trim() || "local";
}

