export type PageCachePolicy = "static-page" | "blog-page";

const STATIC_PAGE_S_MAXAGE = 3600;
const BLOG_PAGE_S_MAXAGE = 300;
const STALE_WHILE_REVALIDATE = 86_400;

const STATIC_PATHS = new Set(["/", "/pricing", "/privacy", "/terms"]);
const BLOG_PATH_PATTERN = /^\/blog(?:\/[^/]+)?$/;

export function pageCachePolicy(pathname: string): PageCachePolicy | null {
  if (STATIC_PATHS.has(pathname)) {
    return "static-page";
  }
  return BLOG_PATH_PATTERN.test(pathname) ? "blog-page" : null;
}

export function buildPageCacheControl(policy: PageCachePolicy): string {
  const sMaxage = policy === "static-page" ? STATIC_PAGE_S_MAXAGE : BLOG_PAGE_S_MAXAGE;
  return `public, max-age=0, must-revalidate, s-maxage=${sMaxage}, stale-while-revalidate=${STALE_WHILE_REVALIDATE}`;
}

// Match Better-Auth session cookies (cookiePrefix = "openstarter").
// 匹配 Better-Auth 会话 Cookie（cookiePrefix 为 "openstarter"），避免将登录态 HTML 写入公共边缘缓存。
const AUTH_SESSION_COOKIE_PATTERN = /(?:^|;\s*)(?:__Secure-)?openstarter\.session_/i;

export function hasAuthSessionCookie(headers?: Headers): boolean {
  const cookie = headers?.get("cookie");
  return cookie ? AUTH_SESSION_COOKIE_PATTERN.test(cookie) : false;
}

export function applyPageCacheHeaders(
  pathname: string,
  method: string,
  response: Response,
  requestHeaders?: Headers,
): Response {
  const policy = pageCachePolicy(pathname);
  if (!policy || method !== "GET") {
    return response;
  }
  if (hasAuthSessionCookie(requestHeaders)) {
    return response;
  }
  if (response.status < 200 || response.status >= 300) {
    return response;
  }
  const headers = response.headers;
  if (headers.has("cache-control") || headers.has("set-cookie")) {
    return response;
  }
  const contentType = headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) {
    return response;
  }
  const withCache = new Headers(headers);
  withCache.set("cache-control", buildPageCacheControl(policy));
  return new Response(response.body, {
    headers: withCache,
    status: response.status,
    statusText: response.statusText,
  });
}
