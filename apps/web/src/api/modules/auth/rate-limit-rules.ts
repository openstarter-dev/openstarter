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

export function authRateLimitBindingAvailable(): boolean {
  return readAuthRateLimiter(AUTH_RATE_LIMIT_DEFAULT.binding) !== undefined;
}
