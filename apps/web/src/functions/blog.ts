import { createServerFn } from "@tanstack/react-start";
import * as z from "zod/mini";

import { localeMiddleware } from "@/middleware/locale";

const blogListInput = z.object({
  category: z.optional(z.string().check(z.minLength(1), z.maxLength(100))),
  page: z.optional(z.pipe(z.coerce.number(), z.int().check(z.gte(1)))),
  pageSize: z.optional(z.pipe(z.coerce.number(), z.int().check(z.gte(1), z.lte(100)))),
});

const blogSlugInput = z.object({
  slug: z.string().check(z.minLength(1), z.maxLength(200)),
});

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

export const getBlogPostFn = createServerFn({ method: "GET" })
  .middleware([localeMiddleware])
  .validator((input: unknown) => blogSlugInput.parse(input))
  .handler(async ({ data, context }) => {
    const { fetchBlogPostCached } = await import("@/lib/blog.server");
    const post = await fetchBlogPostCached(data.slug);
    return { locale: context.locale, post };
  });
