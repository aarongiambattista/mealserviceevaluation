import fs from "node:fs";
import path from "node:path";

const TTL_SECONDS = 60 * 60 * 24; // 24h cache TTL

interface CacheRecord<T> {
  value: T;
  expiresAt: number;
}

// Singleton SQLite connection using Node 22.5+/24 built-in node:sqlite,
// with graceful in-memory Map fallback if deployed to restricted edge runtime.
let sqliteDb: any = null;
let sqliteInitAttempted = false;
const memoryCache = new Map<string, CacheRecord<unknown>>();

function getSqliteDb() {
  if (sqliteInitAttempted) return sqliteDb;
  sqliteInitAttempted = true;
  try {
    // Dynamic runtime lookup so Cloudflare Workers / OpenNext esbuild bundler never fails resolving node:sqlite
    const runtimeRequire = Function("mod", "return require(mod)") as NodeRequire;
    const { DatabaseSync } = runtimeRequire("node:sqlite");
    const dataDir = path.join(process.cwd(), ".data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const dbPath = path.join(dataDir, "grocery-cache.sqlite");
    sqliteDb = new DatabaseSync(dbPath);
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS price_cache (
        cache_key TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_price_cache_expires ON price_cache(expires_at);
    `);
  } catch {
    sqliteDb = null;
  }
  return sqliteDb;
}

export async function getCachedValue<T>(key: string): Promise<T | null> {
  const now = Math.floor(Date.now() / 1000);

  // 1. Optional Upstash Serverless Redis (Production)
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (redisUrl && redisToken) {
    try {
      const res = await fetch(`${redisUrl}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${redisToken}` },
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | null };
        if (data.result) {
          return JSON.parse(data.result) as T;
        }
      }
    } catch {
      // Fall through to local SQLite/memory
    }
  }

  // 2. Local SQLite Cache
  const db = getSqliteDb();
  if (db) {
    try {
      const stmt = db.prepare(
        "SELECT payload, expires_at FROM price_cache WHERE cache_key = ?"
      );
      const row = stmt.get(key) as { payload: string; expires_at: number } | undefined;
      if (row) {
        if (row.expires_at > now) {
          return JSON.parse(row.payload) as T;
        }
        db.prepare("DELETE FROM price_cache WHERE cache_key = ?").run(key);
      }
    } catch {
      // Fall through to memory
    }
  }

  // 3. In-memory fallback
  const mem = memoryCache.get(key);
  if (mem && mem.expiresAt > now) {
    return mem.value as T;
  }
  return null;
}

export async function setCachedValue<T>(
  key: string,
  value: T,
  ttlSeconds = TTL_SECONDS
): Promise<void> {
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  const serialized = JSON.stringify(value);

  // 1. Upstash Redis if configured
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (redisUrl && redisToken) {
    try {
      await fetch(
        `${redisUrl}/set/${encodeURIComponent(key)}/${encodeURIComponent(serialized)}/EX/${ttlSeconds}`,
        {
          headers: { Authorization: `Bearer ${redisToken}` },
          cache: "no-store",
        }
      );
    } catch {
      // Ignore network cache write failure
    }
  }

  // 2. Local SQLite
  const db = getSqliteDb();
  if (db) {
    try {
      const stmt = db.prepare(`
        INSERT INTO price_cache (cache_key, payload, expires_at)
        VALUES (?, ?, ?)
        ON CONFLICT(cache_key) DO UPDATE SET
          payload = excluded.payload,
          expires_at = excluded.expires_at
      `);
      stmt.run(key, serialized, expiresAt);
    } catch {
      // Fall through
    }
  }

  // 3. Memory fallback
  memoryCache.set(key, { value, expiresAt });
}

export function getCacheBackendName(): string {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return "Upstash Serverless Redis + Local SQLite";
  }
  if (getSqliteDb()) {
    return "Node Built-in SQLite (.data/grocery-cache.sqlite)";
  }
  return "In-Memory Ephemeral Cache";
}
