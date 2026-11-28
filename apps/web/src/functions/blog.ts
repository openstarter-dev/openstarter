// Blog server functions: keep top-level imports client-safe and load server RPC inside handlers.
// 博客服务端函数：顶层导入保持纯客户端安全，仅在 handler 内动态加载服务端 RPC。
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { localeMiddleware } from "@/middleware/locale";

const blogListInput = z.object({
  category: z.string().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

const blogSlugInput = z.object({
  slug: z.string().min(1).max(200),
});

// Load paginated blog posts on the server with active locale context.
// 在服务端结合当前语言上下文加载分页博客列表。
export const getBlogPostsFn = createServerFn({ method: "GET" })
  .middleware([localeMiddleware])
  .validator((input: unknown) => blogListInput.parse(input))
  .handler(async ({ data, context }) => {
    const { fetchBlogListCached } = await import("@/lib/blog.server");
    const payload = await fetchBlogListCached(data);
    return {
      locale: context.locale,
      activeCategory: data.category ?? null,
      items: payload.items,
      total: payload.total,
    };
  });

// Load a single blog post by slug on the server with active locale context.
// 在服务端结合当前语言上下文按 slug 加载单篇博客。
export const getBlogPostFn = createServerFn({ method: "GET" })
  .middleware([localeMiddleware])
  .validator((input: unknown) => blogSlugInput.parse(input))
  .handler(async ({ data, context }) => {
    const { fetchBlogPostCached } = await import("@/lib/blog.server");
    const post = await fetchBlogPostCached(data.slug);
    return { locale: context.locale, post };
  });
