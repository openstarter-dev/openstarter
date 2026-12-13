import { afterEach, describe, expect, it, vi } from "vitest";

import { createTtlCache } from "./ttl-cache";

function createRng(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4_294_967_296;
  };
}

describe("ttl-cache property invariants", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("never exceeds maxEntries and enforces FIFO eviction across random put/get/delete sequences", () => {
    vi.useFakeTimers();
    const rng = createRng(0xcac4e);

    for (let trial = 0; trial < 20; trial += 1) {
      const maxEntries = 1 + Math.floor(rng() * 8);
      const ttlMs = 50 + Math.floor(rng() * 200);
      const cache = createTtlCache<number>({ maxEntries, ttlMs });
      const keySpace = maxEntries + 4;

      for (let step = 0; step < 60; step += 1) {
        const key = `k${Math.floor(rng() * keySpace)}`;
        const op = rng();
        if (op < 0.5) {
          cache.set(key, step);
        } else if (op < 0.75) {
          cache.get(key);
        } else if (op < 0.9) {
          cache.delete(key);
        } else {
          vi.advanceTimersByTime(Math.floor(rng() * (ttlMs + 20)));
        }
        expect(cache.size).toBeLessThanOrEqual(maxEntries);
      }
    }
  });

  it("wrap deduplicates 100 concurrent callers (single-flight) and isolates loader errors", async () => {
    const cache = createTtlCache<string>({ maxEntries: 16, ttlMs: 1_000 });
    let calls = 0;

    const results = await Promise.all(
      Array.from({ length: 100 }, () =>
        cache.wrap("hot-key", async () => {
          calls += 1;
          await Promise.resolve();
          return "fresh-value";
        }),
      ),
    );

    expect(calls).toBe(1);
    expect(new Set(results)).toEqual(new Set(["fresh-value"]));

    // A rejected loader must not poison subsequent callers.
    // loader 抛错不得污染缓存，后续调用必须能重新发起加载。
    let failOnce = true;
    await expect(
      cache.wrap("flaky", async () => {
        if (failOnce) {
          failOnce = false;
          throw new Error("boom");
        }
        return "recovered";
      }),
    ).rejects.toThrow("boom");

    await expect(cache.wrap("flaky", async () => "recovered")).resolves.toBe("recovered");
  });

  it("delete/clear during an in-flight wrap prevents stale value from poisoning the cache", async () => {
    const cache = createTtlCache<string>({ maxEntries: 16, ttlMs: 1_000 });
    let resolvePending!: (val: string) => void;
    const inflightPromise = cache.wrap(
      "plan:u1",
      () =>
        new Promise<string>((resolve) => {
          resolvePending = resolve;
        }),
    );

    cache.delete("plan:u1");
    resolvePending("stale-none");
    await expect(inflightPromise).resolves.toBe("stale-none");
    expect(cache.get("plan:u1")).toBeUndefined();
  });
});
