/** Fixed-window per-key rate limiter (in-memory, single process). */
export class RateLimiter {
  private hits = new Map<string, { count: number; reset: number }>();
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {
    this.timer = setInterval(() => this.sweep(), this.windowMs);
    // Do not keep the process alive solely for cleanup.
    this.timer.unref?.();
  }

  check(key: string): boolean {
    const now = Date.now();
    const entry = this.hits.get(key);
    if (!entry || now > entry.reset) {
      this.hits.set(key, { count: 1, reset: now + this.windowMs });
      return true;
    }
    if (entry.count >= this.max) return false;
    entry.count++;
    return true;
  }

  private sweep(): void {
    const now = Date.now();
    for (const [k, v] of this.hits) if (now > v.reset) this.hits.delete(k);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
