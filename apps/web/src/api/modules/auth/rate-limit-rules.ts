// Better-Auth built-in D1 rate-limit rule definitions.
// Better-Auth 内置 D1 限流规则定义。

export interface AuthRateLimitRule {
  max: number;
  window: number;
}

const SIGN_IN: AuthRateLimitRule = { max: 10, window: 60 };
const SIGN_UP: AuthRateLimitRule = { max: 5, window: 60 };
const STRICT: AuthRateLimitRule = { max: 3, window: 60 };

export const AUTH_RATE_LIMIT_DEFAULT: AuthRateLimitRule = {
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

export function toBetterAuthCustomRules(): Record<string, AuthRateLimitRule> {
  return Object.fromEntries(
    Object.entries(AUTH_RATE_LIMIT_RULES).map(([pattern, rule]) => [
      pattern,
      { max: rule.max, window: rule.window },
    ]),
  );
}
