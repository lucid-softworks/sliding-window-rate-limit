export interface SlidingWindowRateLimitOptions {
  readonly limit: number;
  readonly window: number;
  readonly now?: () => number;
}

export interface RateLimitDecision {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfter: number;
}

/** Exact sliding-window rate limiter with independent generic keys. */
export class SlidingWindowRateLimiter<TKey = string> {
  private readonly timestamps = new Map<TKey, number[]>();
  private readonly now: () => number;

  constructor(readonly options: SlidingWindowRateLimitOptions) {
    if (!Number.isInteger(options.limit) || options.limit < 1) {
      throw new RangeError("limit must be a positive integer");
    }
    if (!Number.isFinite(options.window) || options.window <= 0) {
      throw new RangeError("window must be positive and finite");
    }
    this.now = options.now ?? Date.now;
  }

  take(key: TKey): RateLimitDecision {
    const now = this.now();
    const values = this.prune(key, now);
    if (values.length >= this.options.limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfter: (values[0] as number) + this.options.window - now,
      };
    }
    values.push(now);
    this.timestamps.set(key, values);
    return {
      allowed: true,
      remaining: this.options.limit - values.length,
      retryAfter: 0,
    };
  }

  remaining(key: TKey): number {
    return this.options.limit - this.prune(key, this.now()).length;
  }

  reset(key?: TKey): void {
    if (key === undefined) this.timestamps.clear();
    else this.timestamps.delete(key);
  }

  private prune(key: TKey, now: number): number[] {
    const cutoff = now - this.options.window;
    return (this.timestamps.get(key) ?? []).filter(
      (timestamp) => timestamp > cutoff,
    );
  }
}
