declare global {
  // eslint-disable-next-line no-var
  var __mjRateBuckets: Map<string, number[]> | undefined;
}

function getStore(): Map<string, number[]> {
  if (!globalThis.__mjRateBuckets) {
    globalThis.__mjRateBuckets = new Map<string, number[]>();
  }
  return globalThis.__mjRateBuckets;
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
};

export function checkRateLimit(
  bucket: string,
  key: string,
  limit: number,
  windowMs: number,
  nowMs: number = Date.now(),
): RateLimitResult {
  const store = getStore();
  const composite = `${bucket}:${key}`;
  const cutoff = nowMs - windowMs;
  const existing = (store.get(composite) ?? []).filter((ts) => ts > cutoff);

  // Opportunistic pruning if map grows large
  if (store.size > 5000) {
    for (const [k, list] of store.entries()) {
      const fresh = list.filter((ts) => ts > cutoff);
      if (fresh.length === 0) store.delete(k);
      else store.set(k, fresh);
    }
  }

  if (existing.length >= limit) {
    const oldest = existing[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    store.set(composite, existing);
    return { ok: false, remaining: 0, retryAfterSec };
  }

  existing.push(nowMs);
  store.set(composite, existing);
  return {
    ok: true,
    remaining: Math.max(0, limit - existing.length),
    retryAfterSec: 0,
  };
}

export function resetRateLimits(): void {
  getStore().clear();
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  return "127.0.0.1";
}
