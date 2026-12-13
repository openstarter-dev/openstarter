import { rateLimit as rateLimitTable } from "../db/schema";
import { db } from "../db/server";
import { respErr } from "@/shared";
import { getUuid } from "@/shared/id";
import { logger } from "@/shared/logger";
import { lt, sql } from "drizzle-orm";
import { createMiddleware } from "hono/factory";

import { readBooleanEnv, readEnv } from "../lib/env";

const MS_PER_SECOND = 1000;
const STATUS_TOO_MANY_REQUESTS = 429;

const RATE_LIMIT_RETENTION_MS = 60 * 60 * 1000;

const RATE_LIMIT_SWEEP_PROBABILITY = 0.01;

export interface RateLimitOptions {
  max: number;

  scope: string;

  windowSec: number;
}

// Trust cf-connecting-ip in production; only fall back to proxy headers in non-prod or when explicitly opted in.
// 生产环境优先且仅信任 Cloudflare 注入的 cf-connecting-ip，防止客户端伪造 x-forwarded-for/x-real-ip 绕过限流。
export function resolveIdentity(userId: string | undefined, headers: Headers): string | undefined {
  if (userId) {
    return `u:${userId}`;
  }
  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp) {
    return `ip:${cfIp}`;
  }

  const trustProxyHeaders =
    readEnv("NODE_ENV") !== "production" || readBooleanEnv("RATE_LIMIT_TRUST_PROXY_HEADERS", false);
  if (!trustProxyHeaders) {
    return undefined;
  }

  const fallbackIp = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0];
  return fallbackIp?.trim() ? `ip:${fallbackIp.trim()}` : undefined;
}

async function hit(key: string, windowMs: number) {
  const now = Date.now();
  // SQLite uses integer affinity rather than PostgreSQL bigint.
  // SQLite 使用 integer 类型而非 PostgreSQL 的 bigint。
  const nowSql = sql`cast(${now} as integer)`;
  const expired = sql`${nowSql} - ${rateLimitTable.lastRequest} >= ${windowMs}`;

  const [row] = await db()
    .insert(rateLimitTable)
    .values({ count: 1, id: getUuid(), key, lastRequest: now })
    .onConflictDoUpdate({
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimitTable.count} + 1 end`,
        lastRequest: sql`case when ${expired} then ${nowSql} else ${rateLimitTable.lastRequest} end`,
      },
      target: rateLimitTable.key,
    })
    .returning({ count: rateLimitTable.count, lastRequest: rateLimitTable.lastRequest });

  return { count: row?.count ?? 1, lastRequest: Number(row?.lastRequest ?? now), now };
}

async function sweepExpiredRows(now: number): Promise<void> {
  await db()
    .delete(rateLimitTable)
    .where(lt(rateLimitTable.lastRequest, now - RATE_LIMIT_RETENTION_MS));
}

// Offload expired-row cleanup to Workers waitUntil when available so responses are not blocked.
// 存在 Cloudflare ExecutionContext 时通过 waitUntil 异步清理过期记录，避免阻塞请求热路径。
function scheduleSweep(
  c: { readonly executionCtx: { waitUntil: (promise: Promise<unknown>) => void } },
  now: number,
): void {
  const task = sweepExpiredRows(now).catch((error) => {
    logger.warn("[api] rate limit sweep failed", error);
  });
  try {
    c.executionCtx.waitUntil(task);
  } catch {
    // Non-Workers environment (e.g. unit tests / Node): run detached without blocking.
    // 非 Workers 运行时（如单测/Node 环境）直接后台执行不阻塞响应。
    void task;
  }
}

export function rateLimit(options: RateLimitOptions) {
  const windowMs = options.windowSec * MS_PER_SECOND;

  return createMiddleware<{ Variables: { userId?: string } }>(async (c, next) => {
    if (readEnv("NODE_ENV") === "test") {
      await next();
      return;
    }

    const identity = resolveIdentity(c.get("userId"), c.req.raw.headers);
    if (!identity) {
      await next();
      return;
    }

    try {
      const { count, lastRequest, now } = await hit(`api:${options.scope}:${identity}`, windowMs);
      if (Math.random() < RATE_LIMIT_SWEEP_PROBABILITY) {
        scheduleSweep(c, now);
      }
      if (count > options.max) {
        const retryAfter = Math.max(1, Math.ceil((lastRequest + windowMs - now) / MS_PER_SECOND));
        c.header("Retry-After", String(retryAfter));
        return c.json(respErr("Too many requests"), STATUS_TOO_MANY_REQUESTS);
      }
    } catch (error) {
      logger.warn("[api] rate limit check failed, allowing request", error);
    }

    await next();
  });
}
