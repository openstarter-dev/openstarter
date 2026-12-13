import { env } from "../../lib/env";

export interface AuthRateLimitRule {
  binding: string;
  max: number;
  window: number;
}

export interface RateLimiterBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

const SIGN_IN: AuthRateLimitRule = { binding: "AUTH_RATE_LIMIT_SIGNIN", max: 10, window: 60 };
const SIGN_UP: AuthRateLimitRule = { binding: "AUTH_RATE_LIMIT_SIGNUP", max: 5, window: 60 };
const STRICT: AuthRateLimitRule = { binding: "AUTH_RATE_LIMIT_STRICT", max: 3, window: 60 };

export const AUTH_RATE_LIMIT_DEFAULT: AuthRateLimitRule = {
  binding: "AUTH_RATE_LIMIT_DEFAULT",
  max: 100,
  window: 60,
};

export const AUTH_RATE_LIMIT_RULES: Record<string, AuthRateLimitRule> = {
  "/request-password-reset": STRICT,
  "/sign-in/email": SIGN_IN,
  "/sign-in/*": SIGN_IN,
  "/sign-up/email": SIGN_UP,
  "/reset-password": SIGN_IN,
  "/verify-email": SIGN_IN,
  "/email-otp/*": SIGN_UP,
  "/magic-link/*": SIGN_UP,
  "/two-factor/*": SIGN_IN,
};

function matchesPattern(pattern: string, path: string): boolean {
  if (!pattern.includes("*")) {
    return pattern === path;
  }
  const prefix = pattern.slice(0, pattern.indexOf("*"));
  return path.startsWith(prefix) && !path.slice(prefix.length).includes("/");
}

/**
 * Normalize an auth URL or path (collapse slashes, strip trailing slash, lowercase) so
 * path obfuscation cannot downgrade strict rate limits to the default tier.
 * 规范化鉴权请求路径（折叠连续斜杠、去尾斜杠、转小写），防止通过大小写或重复斜杠绕过严格限流。
 */
export function normalizeAuthPath(urlOrPath: string): string {
  let rawPath = urlOrPath;
  if (urlOrPath.startsWith("http://") || urlOrPath.startsWith("https://")) {
    rawPath = new URL(urlOrPath).pathname;
  }
  const collapsed = rawPath.replace(/\/+/g, "/").replace(/\/+$/, "").toLowerCase() || "/";
  const authPrefix = "/api/auth";
  return collapsed.startsWith(authPrefix) ? collapsed.slice(authPrefix.length) || "/" : collapsed;
}

export function resolveAuthRateLimitRule(path: string): AuthRateLimitRule {
  for (const [pattern, rule] of Object.entries(AUTH_RATE_LIMIT_RULES)) {
    if (matchesPattern(pattern, path)) {
      return rule;
    }
  }
  return AUTH_RATE_LIMIT_DEFAULT;
}

export function toBetterAuthCustomRules(): Record<string, { max: number; window: number }> {
  return Object.fromEntries(
    Object.entries(AUTH_RATE_LIMIT_RULES).map(([pattern, rule]) => [
      pattern,
      { max: rule.max, window: rule.window },
    ]),
  );
}

export function readAuthRateLimiter(binding: string): RateLimiterBinding | undefined {
  const candidate = env[binding] as RateLimiterBinding | undefined;
  return candidate && typeof candidate.limit === "function" ? candidate : undefined;
}

const REQUIRED_AUTH_RATE_LIMIT_BINDINGS = Array.from(
  new Set([
    AUTH_RATE_LIMIT_DEFAULT.binding,
    ...Object.values(AUTH_RATE_LIMIT_RULES).map((rule) => rule.binding),
  ]),
);

export function authRateLimitBindingAvailable(): boolean {
  // Only disable Better-Auth's D1 fallback when every rate-limit tier binding is configured.
  // 仅当全部限流分级绑定均就绪时才关闭 Better-Auth 的 D1 兜底，避免部分绑定缺失导致登录接口失防。
  return REQUIRED_AUTH_RATE_LIMIT_BINDINGS.every(
    (binding) => readAuthRateLimiter(binding) !== undefined,
  );
}
