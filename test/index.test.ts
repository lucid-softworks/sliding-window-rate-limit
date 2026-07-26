import { describe, expect, it } from "vitest";

import { SlidingWindowRateLimiter } from "../src/index.js";

describe("SlidingWindowRateLimiter", () => {
  it.each([
    [{ limit: 0, window: 1 }, "limit"],
    [{ limit: 1, window: 0 }, "window"],
  ] as const)("rejects invalid options", (options, message) => {
    expect(() => new SlidingWindowRateLimiter(options)).toThrow(message);
  });

  it("limits each key within an exact sliding window", () => {
    let now = 100;
    const limiter = new SlidingWindowRateLimiter<string>({
      limit: 2,
      window: 10,
      now: () => now,
    });
    expect(limiter.take("a")).toEqual({
      allowed: true,
      remaining: 1,
      retryAfter: 0,
    });
    now = 105;
    expect(limiter.take("a")).toEqual({
      allowed: true,
      remaining: 0,
      retryAfter: 0,
    });
    expect(limiter.take("a")).toEqual({
      allowed: false,
      remaining: 0,
      retryAfter: 5,
    });
    expect(limiter.remaining("b")).toBe(2);
    now = 111;
    expect(limiter.remaining("a")).toBe(1);
  });

  it("resets one key or all keys", () => {
    const limiter = new SlidingWindowRateLimiter<string>({
      limit: 1,
      window: 10,
    });
    limiter.take("a");
    limiter.take("b");
    limiter.reset("a");
    expect(limiter.remaining("a")).toBe(1);
    expect(limiter.remaining("b")).toBe(0);
    limiter.reset();
    expect(limiter.remaining("b")).toBe(1);
  });
});
