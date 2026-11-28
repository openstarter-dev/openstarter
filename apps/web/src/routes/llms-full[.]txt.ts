// Server-only route: prevent SEO server helpers and API runtime from entering client bundle.
// 纯服务端路由：防止 SEO 服务端工具与 API 运行时代码进入 client bundle。
import "@tanstack/react-start/server-only";

import { createFileRoute } from "@tanstack/react-router";

import {
  buildLlmsFullTxt,
  fetchSeoArticlesWithContent,
  getSiteOrigin,
  SEO_CACHE_CONTROL,
} from "@/lib/marketing/seo";

export const Route = createFileRoute("/llms-full.txt")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = getSiteOrigin(request);
        const articles = await fetchSeoArticlesWithContent();
        return new Response(buildLlmsFullTxt(origin, articles), {
          headers: {
            "Cache-Control": SEO_CACHE_CONTROL,
            "Content-Type": "text/plain; charset=utf-8",
          },
        });
      },
    },
  },
});
