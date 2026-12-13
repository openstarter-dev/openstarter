import { respErr } from "@/shared";
import { logger } from "@/shared/logger";
import { createMiddleware } from "hono/factory";

import {
  AUTH_RATE_LIMIT_DEFAULT,
  normalizeAuthPath,
  readAuthRateLimiter,
  resolveAuthRateLimitRule,
} from "../modules/auth/rate-limit-rules";
import { resolveIdentity } from "./rate-limit";

const STATUS_TOO_MANY_REQUESTS = 429;

export const authRateLimit = createMiddleware(async (c, next) => {
  const path = normalizeAuthPath(c.req.url);
  const rule = resolveAuthRateLimitRule(path);
  const limiter =
    readAuthRateLimiter(rule.binding) ?? readAuthRateLimiter(AUTH_RATE_LIMIT_DEFAULT.binding);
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
