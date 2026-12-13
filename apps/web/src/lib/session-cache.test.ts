import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resolveSession } from "./session-cache";

const state = vi.hoisted(() => ({
  cached: undefined as { data?: unknown } | undefined,
  hydrate: vi.fn(),
  serverCalls: 0,
  serverSession: { data: null as unknown, error: null as unknown },
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    $store: { atoms: { session: { get: () => state.cached } } },
    hydrateSession: (session: unknown) => state.hydrate(session),
  },
}));

vi.mock("@/functions/session", () => ({
  getServerSessionFn: vi.fn(async () => {
    state.serverCalls += 1;
    return state.serverSession;
  }),
}));

function sessionData(expiresInMs: number) {
  return {
    session: { expiresAt: new Date(Date.now() + expiresInMs), token: "token" },
    user: { id: "user-1", name: "Ada", email: "ada@example.com" },
  };
}

beforeEach(() => {
  state.cached = undefined;
  state.serverCalls = 0;
  state.serverSession = { data: sessionData(60_000), error: null };
  state.hydrate.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("resolveSession", () => {
  it("客户端已有未过期会话时直接复用，不请求服务端", async () => {
    const data = sessionData(60_000);
    state.cached = { data };

    const result = await resolveSession();

    expect(result.data).toBe(data);
    expect(state.serverCalls).toBe(0);
  });

  it("缓存会话已过期时回落到服务端", async () => {
    state.cached = { data: sessionData(-1_000) };

    await resolveSession();

    expect(state.serverCalls).toBe(1);
  });

  it("无缓存时请求服务端并回填会话 atom", async () => {
    const result = await resolveSession();

    expect(state.serverCalls).toBe(1);
    expect(state.hydrate).toHaveBeenCalledWith(state.serverSession.data);
    expect(result.data).toBe(state.serverSession.data);
  });

  it("SSR 环境始终请求服务端", async () => {
    vi.stubGlobal("window", undefined);
    state.cached = { data: sessionData(60_000) };

    await resolveSession();

    expect(state.serverCalls).toBe(1);
  });

  it("未登录时返回空会话且不回填 atom", async () => {
    state.serverSession = { data: null, error: null };

    const result = await resolveSession();

    expect(result.data).toBeNull();
    expect(state.hydrate).not.toHaveBeenCalled();
  });
});
