// Unit tests for CLI API client envelope unwrapping and error mapping.
// CLI API 客户端单元测试：覆盖 Bearer 鉴权头、响应信封解包与 HTTP/业务错误映射。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const configState = vi.hoisted(() => ({
  accessToken: undefined as string | undefined,
  apiUrl: "https://api.example.com",
  authenticated: false,
  clearAuth: vi.fn(),
}));

vi.mock("./config.js", () => ({
  config: {
    clearAuth: configState.clearAuth,
    getAccessToken: () => configState.accessToken,
    getApiUrl: () => configState.apiUrl,
    isAuthenticated: () => configState.authenticated,
  },
}));

import { createApiClient, requireAuthOrThrow } from "./api-client.js";
import { ApiError, AuthError, NetworkError } from "./errors.js";

describe("cli api-client", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    configState.accessToken = undefined;
    configState.apiUrl = "https://api.example.com";
    configState.authenticated = false;
    configState.clearAuth.mockReset();
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("throws AuthError when not authenticated", () => {
    expect(() => requireAuthOrThrow()).toThrow(AuthError);

    configState.authenticated = true;
    expect(() => requireAuthOrThrow()).not.toThrow();
  });

  it("attaches Bearer token and unwraps { code: 0, data } envelope", async () => {
    configState.accessToken = "tok_abc";
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ code: 0, data: { status: "ok" }, message: "ok" }), {
        status: 200,
      }),
    );

    const client = createApiClient();
    const result = await client.request<{ status: string }>("/api/status");

    expect(result).toEqual({ status: "ok" });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/api/status",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer tok_abc",
          "Content-Type": "application/json",
        }),
      }),
    );
  });

  it("clears auth and throws AuthError on HTTP 401", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 401 }));

    const client = createApiClient();
    await expect(client.request("/api/profile")).rejects.toThrow(AuthError);
    expect(configState.clearAuth).toHaveBeenCalledTimes(1);
  });

  it("maps HTTP 422 validation envelope and non-zero business code to ApiError", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ code: -1, message: "invalid name" }), { status: 422 }),
    );
    const client = createApiClient();
    await expect(client.request("/api/profile")).rejects.toThrow(ApiError);

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ code: -1, message: "quota exceeded" }), { status: 200 }),
    );
    await expect(client.request("/api/profile")).rejects.toThrow("quota exceeded");
  });

  it("wraps fetch failures into NetworkError", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));

    const client = createApiClient();
    await expect(client.request("/api/status")).rejects.toThrow(NetworkError);
  });
});
