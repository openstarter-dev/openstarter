// Server-only in-process RPC client backed directly by Hono `app.fetch`.
// 纯服务端进程内 RPC 客户端，直接复用 Hono `app.fetch`，禁止暴露在 client 子路径下。
import "@tanstack/react-start/server-only";

import { hc } from "hono/client";

import { app, type AppType } from "./index";

export type InternalRpcClient = ReturnType<typeof hc<AppType>>;

// Create a typed RPC client that dispatches requests in-process without network hops.
// 创建进程内直连的类型安全 RPC 客户端，避免多余的网络回环。
export function createInternalRpc(baseUrl: string): InternalRpcClient {
  return hc<AppType>(baseUrl, {
    fetch: (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const Ctor = Request as unknown as new (
        input: string | Request,
        init?: RequestInit,
      ) => Request;
      const resolved = input instanceof URL ? input.href : input;
      return Promise.resolve(app.fetch(new Ctor(resolved, init)));
    },
  });
}
