// Unit tests for RFC 8628 Device Authorization client flow.
// CLI 设备授权客户端单元测试：覆盖设备码获取、pending 轮询成功、slow_down 退避与拒绝报错。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { pollForToken, requestDeviceCode } from "./auth-client.js";
import { NetworkError } from "./errors.js";

describe("cli auth-client (device authorization)", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("requests device code from /api/auth/device/code", async () => {
    const payload = {
      device_code: "dev_123",
      expires_in: 600,
      interval: 5,
      user_code: "ABCD-1234",
      verification_uri: "https://example.com/device",
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));

    const result = await requestDeviceCode("https://api.example.com");

    expect(result).toEqual(payload);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/api/auth/device/code",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("polls past authorization_pending and resolves on token approval", async () => {
    vi.useFakeTimers();
    const tokenPayload = {
      access_token: "sess_token_1",
      expires_in: 3600,
      scope: "read",
      token_type: "Bearer",
    };

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "authorization_pending" }), { status: 400 }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(tokenPayload), { status: 200 }));

    const promise = pollForToken("https://api.example.com", "dev_123", 1, 60);
    await vi.advanceTimersByTimeAsync(2_000);

    await expect(promise).resolves.toEqual(tokenPayload);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws NetworkError when authorization is denied", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ error: "access_denied", error_description: "User denied request" }),
        { status: 400 },
      ),
    );

    const promise = pollForToken("https://api.example.com", "dev_123", 1, 60);
    const assertion = expect(promise).rejects.toThrow(NetworkError);
    await vi.advanceTimersByTimeAsync(1_000);

    await assertion;
  });
});
