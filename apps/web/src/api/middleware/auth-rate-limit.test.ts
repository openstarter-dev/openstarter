import { Hono } from "hono";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { logger } from "@/shared/logger";
import { authRateLimit } from "./auth-rate-limit";

const state = vi.hoisted(() => ({
  env: {} as Record<string, unknown>,
  nodeEnv: "production",
}));

vi.mock("../lib/env", () => ({
  env: state.env,
  readBooleanEnv: vi.fn(() => false),
  readEnv: vi.fn(() => state.nodeEnv),
}));

vi.mock("../db/server", () => ({
  db: () => {
    throw new Error("unexpected db access");
  },
}));

vi.mock("@/shared/logger", () => ({
  logger: {
    debug: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
}));

function makeLimiter(outcome: { success: boolean } | Error) {
  return {
    limit: vi.fn(async () => {
      if (outcome instanceof Error) {
        throw outcome;
      }
      return outcome;
    }),
  };
}

function buildApp() {
  const app = new Hono().basePath("/api");
  app.use("/auth/*", authRateLimit);
  app.get("/auth/*", (c) => c.json({ ok: true }));
  return app;
}

const IP_HEADERS = { "cf-connecting-ip": "203.0.113.9" };

function setBindings(bindings: Record<string, unknown>): void {
  for (const key of Object.keys(state.env)) {
    delete state.env[key];
  }
  Object.assign(state.env, bindings);
}

beforeEach(() => {
  setBindings({});
  state.nodeEnv = "production";
});

afterEach(() => {
  vi.mocked(logger.warn).mockClear();
});

describe("auth rate limit middleware", () => {
  it("未配置 binding 时直接放行", async () => {
    const response = await buildApp().request("/api/auth/sign-in/email", { headers: IP_HEADERS });

    expect(response.status).toBe(200);
  });

  it("binding 放行时继续处理请求，并按 身份+路径 计数", async () => {
    const limiter = makeLimiter({ success: true });
    setBindings({ AUTH_RATE_LIMIT_SIGNIN: limiter });

    const response = await buildApp().request("/api/auth/sign-in/email", { headers: IP_HEADERS });

    expect(response.status).toBe(200);
    expect(limiter.limit).toHaveBeenCalledWith({ key: "ip:203.0.113.9:/sign-in/email" });
  });

  it("binding 拒绝时返回 429 且不执行路由", async () => {
    const limiter = makeLimiter({ success: false });
    setBindings({ AUTH_RATE_LIMIT_SIGNIN: limiter });

    const response = await buildApp().request("/api/auth/sign-in/email", { headers: IP_HEADERS });

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
  });

  it("按路径选择对应 binding", async () => {
    const strict = makeLimiter({ success: true });
    const fallback = makeLimiter({ success: true });
    setBindings({
      AUTH_RATE_LIMIT_DEFAULT: fallback,
      AUTH_RATE_LIMIT_STRICT: strict,
    });
    const app = buildApp();

    await app.request("/api/auth/request-password-reset", { headers: IP_HEADERS });
    await app.request("/api/auth/get-session", { headers: IP_HEADERS });

    expect(strict.limit).toHaveBeenCalledTimes(1);
    expect(fallback.limit).toHaveBeenCalledTimes(1);
  });

  it("无身份（生产环境无 cf-connecting-ip）时不限流", async () => {
    const limiter = makeLimiter({ success: false });
    setBindings({ AUTH_RATE_LIMIT_SIGNIN: limiter });

    const response = await buildApp().request("/api/auth/sign-in/email", {
      headers: { "x-forwarded-for": "198.51.100.7" },
    });

    expect(response.status).toBe(200);
    expect(limiter.limit).not.toHaveBeenCalled();
  });

  it("binding 异常时 fail-open 放行并记录告警", async () => {
    setBindings({ AUTH_RATE_LIMIT_SIGNIN: makeLimiter(new Error("binding down")) });

    const response = await buildApp().request("/api/auth/sign-in/email", { headers: IP_HEADERS });

    expect(response.status).toBe(200);
    expect(logger.warn).toHaveBeenCalled();
  });
});
