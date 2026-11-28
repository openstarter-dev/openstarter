// Server-only route: prevent SEO server helpers and API runtime from entering client bundle.
// 纯服务端路由：防止 SEO 服务端工具与 API 运行时代码进入 client bundle。
import "@tanstack/react-start/server-only";

import { createFileRoute } from "@tanstack/react-router";

import { buildRobotsTxt, getSiteOrigin, SEO_CACHE_CONTROL } from "@/lib/marketing/seo";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const origin = getSiteOrigin(request);
        return new Response(buildRobotsTxt(origin), {
          headers: {
            "Cache-Control": SEO_CACHE_CONTROL,
            "Content-Type": "text/plain; charset=utf-8",
          },
        });
      },
    },
  },
});
