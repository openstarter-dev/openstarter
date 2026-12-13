export interface TtlCache<V> {
  get(key: string): V | undefined;
  set(key: string, value: V): void;
  delete(key: string): void;
  wrap(key: string, loader: () => Promise<V>): Promise<V>;
  readonly size: number;
  clear(): void;
}

interface Entry<V> {
  expiresAt: number;
  value: V;
}

/**
 * In-process TTL cache with FIFO eviction (per isolate/instance, no cross-process sync).
 * 进程内 TTL 缓存（单 isolate/实例，不跨进程同步），FIFO 逐出。
 */
export function createTtlCache<V>(options: { ttlMs: number; maxEntries?: number }): TtlCache<V> {
  const { ttlMs } = options;
  const maxEntries = Math.max(0, options.maxEntries ?? 128);
  const entries = new Map<string, Entry<V>>();
  // Deduplicate concurrent cache misses (single-flight) and track invalidations to prevent stale writes.
  // 并发缓存未命中单飞合并（防缓存击穿），并用失效版本号防止 delete/clear 后回写脏数据。
  const inFlight = new Map<string, Promise<V>>();
  let generation = 0;

  function get(key: string): V | undefined {
    const entry = entries.get(key);
    if (!entry) {
      return undefined;
    }
    if (entry.expiresAt <= Date.now()) {
      entries.delete(key);
      return undefined;
    }
    return entry.value;
  }

  function set(key: string, value: V): void {
    if (maxEntries === 0) {
      return;
    }
    if (entries.has(key)) {
      entries.delete(key);
    }
    entries.set(key, { value, expiresAt: Date.now() + ttlMs });
    while (entries.size > maxEntries) {
      const oldest = entries.keys().next();
      if (oldest.done) {
        break;
      }
      entries.delete(oldest.value);
    }
  }

  function deleteKey(key: string): void {
    entries.delete(key);
    inFlight.delete(key);
    generation += 1;
  }

  async function wrap(key: string, loader: () => Promise<V>): Promise<V> {
    const cached = get(key);
    if (cached !== undefined) {
      return cached;
    }
    const existing = inFlight.get(key);
    if (existing) {
      return existing;
    }

    const startGeneration = generation;
    const pending = loader().then((value) => {
      if (generation === startGeneration && inFlight.get(key) === pending) {
        set(key, value);
      }
      return value;
    });
    inFlight.set(key, pending);

    try {
      return await pending;
    } finally {
      if (inFlight.get(key) === pending) {
        inFlight.delete(key);
      }
    }
  }

  return {
    get,
    set,
    delete: deleteKey,
    wrap,
    get size() {
      return entries.size;
    },
    clear: () => {
      entries.clear();
      inFlight.clear();
      generation += 1;
    },
  };
}
