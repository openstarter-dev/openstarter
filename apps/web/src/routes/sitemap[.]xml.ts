// Server-only route: prevent SEO server helpers and API runtime from entering client bundle.
// 纯服务端路由：防止 SEO 服务端工具与 API 运行时代码进入 client bundle。
import "@tanstack/react-start/server-only";

import { createFileRoute } from "@tanstack/react-router";

import {
  buildSitemapXml,
  fetchSeoArticles,
  getSiteOrigin,
  SEO_CACHE_CONTROL,
} from "@/lib/marketing/seo";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = getSiteOrigin(request);
        const articles = await fetchSeoArticles();
        return new Response(buildSitemapXml(origin, articles), {
          headers: {
            "Cache-Control": SEO_CACHE_CONTROL,
            "Content-Type": "application/xml; charset=utf-8",
          },
        });
      },
    },
  },
});
