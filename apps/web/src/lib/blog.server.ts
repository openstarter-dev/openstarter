import "@tanstack/react-start/server-only";

import { createInternalRpc } from "@/api/internal";
import { createTtlCache } from "@/shared/ttl-cache";

const INTERNAL_RPC_BASE = "http://blog.internal";
const NOT_FOUND_STATUS = 404;
const BLOG_CACHE_TTL_MS = 60_000;

export interface BlogListQueryInput {
  category?: string;
  page?: number;
  pageSize?: number;
}

function buildListQuery(input: BlogListQueryInput): {
  category?: string;
  page?: string;
  pageSize?: string;
} {
  const query: { category?: string; page?: string; pageSize?: string } = {};
  if (input.category) {
    query.category = input.category;
  }
  if (input.page !== undefined) {
    query.page = String(input.page);
  }
  if (input.pageSize !== undefined) {
    query.pageSize = String(input.pageSize);
  }
  return query;
}

async function fetchBlogList(input: BlogListQueryInput) {
  const rpc = createInternalRpc(INTERNAL_RPC_BASE);
  const res = await rpc.api.blog.$get({ query: buildListQuery(input) });
  if (!res.ok) {
    throw new Error(`Blog list request failed (HTTP ${res.status})`);
  }
  const json = await res.json();
  const payload = json.data;
  if (!payload) {
    throw new Error("Blog list response missing data");
  }
  return { items: payload.items, total: payload.total };
}

async function fetchBlogPost(slug: string) {
  const rpc = createInternalRpc(INTERNAL_RPC_BASE);
  const res = await rpc.api.blog[":slug"].$get({ param: { slug } });
  if (res.status === NOT_FOUND_STATUS) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`Blog post request failed (HTTP ${res.status})`);
  }
  const json = await res.json();
  if (!json.data) {
    throw new Error("Blog post response missing data");
  }
  return json.data;
}

const blogListCache = createTtlCache<Awaited<ReturnType<typeof fetchBlogList>>>({
  maxEntries: 64,
  ttlMs: BLOG_CACHE_TTL_MS,
});
const blogPostCache = createTtlCache<Awaited<ReturnType<typeof fetchBlogPost>>>({
  maxEntries: 128,
  ttlMs: BLOG_CACHE_TTL_MS,
});

export function fetchBlogListCached(input: BlogListQueryInput) {
  const cacheKey = JSON.stringify([input.category ?? null, input.page ?? 1, input.pageSize ?? 12]);
  return blogListCache.wrap(cacheKey, () => fetchBlogList(input));
}

export function fetchBlogPostCached(slug: string) {
  return blogPostCache.wrap(slug, () => fetchBlogPost(slug));
}
