import { APP_CONFIG } from '@/lib/config';

export interface CacheEntry<T> {
  value: T;
  storedAt: number;
  freshUntil: number;
  staleUntil: number;
  negative?: boolean;
}

export interface ObservabilityMetrics {
  raRequests: number;
  ra429: number;
  raErrors: number;
  cacheHits: number;
  cacheMisses: number;
  schemaErrors: number;
  singleflightWaits: number;
}

export interface SharedStore {
  get<T>(key: string): Promise<CacheEntry<T> | null>;
  set<T>(key: string, value: T, ttlSec: number, staleTtlSec?: number, negative?: boolean): Promise<void>;
  del(key: string): Promise<void>;
  increment(key: string, windowSec: number): Promise<number>;
  acquireLock(key: string, ttlMs: number): Promise<boolean>;
  releaseLock(key: string): Promise<void>;
  recordMetric(name: keyof ObservabilityMetrics, delta?: number): void;
  getMetrics(): ObservabilityMetrics;
  ping(): Promise<boolean>;
}

const MAX_MEMORY_ENTRIES = 5000;

class MemorySharedStore implements SharedStore {
  private cache = new Map<string, CacheEntry<unknown>>();
  private counters = new Map<string, { count: number; expiresAt: number }>();
  private locks = new Map<string, number>();
  private metrics: ObservabilityMetrics = {
    raRequests: 0,
    ra429: 0,
    raErrors: 0,
    cacheHits: 0,
    cacheMisses: 0,
    schemaErrors: 0,
    singleflightWaits: 0,
  };

  private key(raw: string): string {
    return `${APP_CONFIG.cacheVersion}:${raw}`;
  }

  private pruneIfNeeded(): void {
    if (this.cache.size <= MAX_MEMORY_ENTRIES) return;
    const now = Date.now();
    for (const [k, v] of this.cache.entries()) {
      if (v.staleUntil < now) this.cache.delete(k);
    }
    if (this.cache.size > MAX_MEMORY_ENTRIES) {
      const oldest = [...this.cache.keys()].slice(0, Math.floor(MAX_MEMORY_ENTRIES / 4));
      for (const k of oldest) this.cache.delete(k);
    }
  }

  async get<T>(rawKey: string): Promise<CacheEntry<T> | null> {
    const k = this.key(rawKey);
    const entry = this.cache.get(k) as CacheEntry<T> | undefined;
    if (!entry) {
      this.metrics.cacheMisses += 1;
      return null;
    }
    if (Date.now() > entry.staleUntil) {
      this.cache.delete(k);
      this.metrics.cacheMisses += 1;
      return null;
    }
    this.metrics.cacheHits += 1;
    return entry;
  }

  async set<T>(
    rawKey: string,
    value: T,
    ttlSec: number,
    staleTtlSec = ttlSec * 6,
    negative = false,
  ): Promise<void> {
    const now = Date.now();
    this.cache.set(this.key(rawKey), {
      value,
      storedAt: now,
      freshUntil: now + ttlSec * 1000,
      staleUntil: now + Math.max(ttlSec, staleTtlSec) * 1000,
      negative,
    });
    this.pruneIfNeeded();
  }

  async del(rawKey: string): Promise<void> {
    this.cache.delete(this.key(rawKey));
  }

  async increment(rawKey: string, windowSec: number): Promise<number> {
    const k = this.key(`rl:${rawKey}`);
    const now = Date.now();
    const existing = this.counters.get(k);
    if (!existing || existing.expiresAt <= now) {
      this.counters.set(k, { count: 1, expiresAt: now + windowSec * 1000 });
      return 1;
    }
    existing.count += 1;
    return existing.count;
  }

  async acquireLock(rawKey: string, ttlMs: number): Promise<boolean> {
    const k = this.key(`lock:${rawKey}`);
    const now = Date.now();
    const expiresAt = this.locks.get(k);
    if (expiresAt && expiresAt > now) return false;
    this.locks.set(k, now + ttlMs);
    return true;
  }

  async releaseLock(rawKey: string): Promise<void> {
    this.locks.delete(this.key(`lock:${rawKey}`));
  }

  recordMetric(name: keyof ObservabilityMetrics, delta = 1): void {
    this.metrics[name] += delta;
  }

  getMetrics(): ObservabilityMetrics {
    return { ...this.metrics };
  }

  async ping(): Promise<boolean> {
    return true;
  }
}

/**
 * Optional Upstash/Redis REST store for multi-instance serverless deployments.
 * Falls back gracefully to in-memory store when REDIS_URL / REDIS_TOKEN are unset.
 */
class RedisRestSharedStore implements SharedStore {
  private fallback = new MemorySharedStore();

  constructor(
    private baseUrl: string,
    private token: string,
  ) {}

  private key(raw: string): string {
    return `${APP_CONFIG.cacheVersion}:${raw}`;
  }

  private async cmd<T = unknown>(args: Array<string | number>): Promise<T | null> {
    try {
      const res = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(args),
        signal: AbortSignal.timeout(2500),
      });
      if (!res.ok) return null;
      const body = (await res.json()) as { result?: T };
      return body.result ?? null;
    } catch {
      return null;
    }
  }

  async get<T>(rawKey: string): Promise<CacheEntry<T> | null> {
    const res = await this.cmd<string>(['GET', this.key(rawKey)]);
    if (!res) {
      return this.fallback.get<T>(rawKey);
    }
    try {
      const parsed = JSON.parse(res) as CacheEntry<T>;
      if (Date.now() > parsed.staleUntil) {
        this.fallback.recordMetric('cacheMisses');
        return null;
      }
      this.fallback.recordMetric('cacheHits');
      return parsed;
    } catch {
      return null;
    }
  }

  async set<T>(
    rawKey: string,
    value: T,
    ttlSec: number,
    staleTtlSec = ttlSec * 6,
    negative = false,
  ): Promise<void> {
    const now = Date.now();
    const maxTtl = Math.max(ttlSec, staleTtlSec);
    const entry: CacheEntry<T> = {
      value,
      storedAt: now,
      freshUntil: now + ttlSec * 1000,
      staleUntil: now + maxTtl * 1000,
      negative,
    };
    await this.fallback.set(rawKey, value, ttlSec, staleTtlSec, negative);
    await this.cmd(['SET', this.key(rawKey), JSON.stringify(entry), 'EX', Math.ceil(maxTtl)]);
  }

  async del(rawKey: string): Promise<void> {
    await this.fallback.del(rawKey);
    await this.cmd(['DEL', this.key(rawKey)]);
  }

  async increment(rawKey: string, windowSec: number): Promise<number> {
    const k = this.key(`rl:${rawKey}`);
    const val = await this.cmd<number>(['INCR', k]);
    if (val === null) return this.fallback.increment(rawKey, windowSec);
    if (val === 1) {
      await this.cmd(['EXPIRE', k, Math.ceil(windowSec)]);
    }
    return val;
  }

  async acquireLock(rawKey: string, ttlMs: number): Promise<boolean> {
    const ok = await this.cmd<string>(['SET', this.key(`lock:${rawKey}`), '1', 'PX', ttlMs, 'NX']);
    if (ok === null) {
      // Could be either held or unreachable; try local guard only if ping fails
      return false;
    }
    return ok === 'OK';
  }

  async releaseLock(rawKey: string): Promise<void> {
    await this.cmd(['DEL', this.key(`lock:${rawKey}`)]);
  }

  recordMetric(name: keyof ObservabilityMetrics, delta = 1): void {
    this.fallback.recordMetric(name, delta);
  }

  getMetrics(): ObservabilityMetrics {
    return this.fallback.getMetrics();
  }

  async ping(): Promise<boolean> {
    const res = await this.cmd<string>(['PING']);
    return res === 'PONG';
  }
}

const globalForStore = globalThis as unknown as { __retrocabiStore?: SharedStore };

export function getSharedStore(): SharedStore {
  if (!globalForStore.__retrocabiStore) {
    const redisUrl = process.env.REDIS_URL?.trim();
    const redisToken = process.env.REDIS_TOKEN?.trim();
    if (redisUrl && redisToken && redisUrl.startsWith('https://')) {
      globalForStore.__retrocabiStore = new RedisRestSharedStore(redisUrl, redisToken);
    } else {
      globalForStore.__retrocabiStore = new MemorySharedStore();
    }
  }
  return globalForStore.__retrocabiStore;
}

export function resetStoreForTests(): void {
  globalForStore.__retrocabiStore = new MemorySharedStore();
}
