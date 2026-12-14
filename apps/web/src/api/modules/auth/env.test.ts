// Unit tests for auth environment parsing and production secret guardrails.
// 服务端认证环境变量解析与生产环境占位密钥防呆单测。

import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.BETTER_AUTH_SECRET ??= "test-auth-secret-for-unit-test";
});

import { parseAuthEnv } from "./env";

describe("parseAuthEnv", () => {
  it("applies defaults in development mode", () => {
    const parsed = parseAuthEnv({
      BETTER_AUTH_SECRET: "dev-secret",
      NODE_ENV: "development",
    });

    expect(parsed.NODE_ENV).toBe("development");
    expect(parsed.MOBILE_APP_SCHEME).toBe("openstarter");
    expect(parsed.GOOGLE_CLIENT_ID).toBe("");
  });

  it("rejects placeholder or short BETTER_AUTH_SECRET in production", () => {
    expect(() =>
      parseAuthEnv({
        BETTER_AUTH_SECRET: "replace-with-a-strong-secret-at-least-32-chars",
        NODE_ENV: "production",
      }),
    ).toThrow(/BETTER_AUTH_SECRET/);

    expect(() =>
      parseAuthEnv({
        BETTER_AUTH_SECRET: "too-short-secret",
        NODE_ENV: "production",
      }),
    ).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("accepts a strong non-placeholder secret of >= 32 characters in production", () => {
    const strongSecret = "prod-strong-secret-value-at-least-32-chars";
    const parsed = parseAuthEnv({
      BETTER_AUTH_SECRET: strongSecret,
      NODE_ENV: "production",
    });

    expect(parsed.NODE_ENV).toBe("production");
    expect(parsed.BETTER_AUTH_SECRET).toBe(strongSecret);
  });
});
