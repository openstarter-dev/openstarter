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

export function createTtlCache<V>(options: { ttlMs: number; maxEntries?: number }): TtlCache<V> {
  const { ttlMs } = options;
  const maxEntries = Math.max(0, options.maxEntries ?? 128);
  const entries = new Map<string, Entry<V>>();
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
