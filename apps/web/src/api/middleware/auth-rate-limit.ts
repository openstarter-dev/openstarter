import { respErr } from "@/shared";
import { logger } from "@/shared/logger";
import { createMiddleware } from "hono/factory";

import { readAuthRateLimiter, resolveAuthRateLimitRule } from "../modules/auth/rate-limit-rules";
import { resolveIdentity } from "./rate-limit";

const AUTH_PREFIX = "/api/auth";
const STATUS_TOO_MANY_REQUESTS = 429;

function toAuthPath(url: string): string {
  const pathname = new URL(url).pathname.replace(/\/+$/, "") || "/";
  return pathname.startsWith(AUTH_PREFIX) ? pathname.slice(AUTH_PREFIX.length) || "/" : pathname;
}

export const authRateLimit = createMiddleware(async (c, next) => {
  const path = toAuthPath(c.req.url);
  const rule = resolveAuthRateLimitRule(path);
  const limiter = readAuthRateLimiter(rule.binding);
  if (!limiter) {
    await next();
    return;
  }

  const identity = resolveIdentity(undefined, c.req.raw.headers);
  if (!identity) {
    await next();
    return;
  }

  try {
    const { success } = await limiter.limit({ key: `${identity}:${path}` });
    if (!success) {
      c.header("Retry-After", String(rule.window));
      return c.json(respErr("Too many requests"), STATUS_TOO_MANY_REQUESTS);
    }
  } catch (error) {
    logger.warn("[api] auth rate limit binding failed, allowing request", error);
  }

  await next();
});
