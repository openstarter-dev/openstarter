// Server-only blog data loader backed by in-process API RPC and short TTL cache.
// 纯服务端博客数据加载器，通过进程内 API RPC 与短时 TTL 缓存获取数据。
import "@tanstack/react-start/server-only";

import { createInternalRpc } from "@openstarter/api/internal";
import { createTtlCache } from "@openstarter/shared/ttl-cache";

const INTERNAL_RPC_BASE = "http://blog.internal";
const NOT_FOUND_STATUS = 404;
const BLOG_CACHE_TTL_MS = 60_000;

export interface BlogListQueryInput {
  category?: string;
  page?: number;
  pageSize?: number;
}

// Convert validated blog list options into string query parameters.
// 将校验后的博客列表参数转换为字符串查询对象。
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

// Fetch paginated blog list via in-process Hono RPC.
// 通过进程内 Hono RPC 拉取分页博客列表。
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

// Fetch single blog post by slug via in-process Hono RPC.
// 通过进程内 Hono RPC 按 slug 拉取单篇博客详情。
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

// Return cached blog list for the given query parameters.
// 按查询参数返回带缓存的博客列表。
export function fetchBlogListCached(input: BlogListQueryInput) {
  const cacheKey = JSON.stringify([input.category ?? null, input.page ?? 1, input.pageSize ?? 12]);
  return blogListCache.wrap(cacheKey, () => fetchBlogList(input));
}

// Return cached blog post for the given slug.
// 按 slug 返回带缓存的单篇博客。
export function fetchBlogPostCached(slug: string) {
  return blogPostCache.wrap(slug, () => fetchBlogPost(slug));
}
