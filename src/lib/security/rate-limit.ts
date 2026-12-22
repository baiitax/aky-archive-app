/**
 * Sliding-window in-memory rate limiter (per server instance).
 * Used on contact submissions, comment submissions, and login form submissions.
 */
export class SlidingWindowRateLimiter {
  private buckets = new Map<string, number[]>();
  private windowMs: number;
  private maxHits: number;

  constructor(options: { windowMs: number; maxHits: number }) {
    this.windowMs = options.windowMs;
    this.maxHits = options.maxHits;
  }

  /** Records a hit and returns `{ success, remaining, retryAfterSeconds }`. */
  public hit(key: string, now: number = Date.now()): { success: boolean; remaining: number; retryAfterSeconds: number } {
    const cutoff = now - this.windowMs;
    const arr = (this.buckets.get(key) ?? []).filter((t) => t > cutoff);
    if (arr.length >= this.maxHits) {
      const oldest = arr[0] ?? now;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.buckets.set(key, arr);
      return { success: false, remaining: 0, retryAfterSeconds };
    }
    arr.push(now);
    this.buckets.set(key, arr);
    // Occasional cleanup of idle keys to prevent memory growth.
    if (this.buckets.size > 10_000) {
      for (const [k, times] of this.buckets.entries()) {
        if (times.every((t) => t <= cutoff)) this.buckets.delete(k);
      }
    }
    return { success: true, remaining: this.maxHits - arr.length, retryAfterSeconds: 0 };
  }
}
