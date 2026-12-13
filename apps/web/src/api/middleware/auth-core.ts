import { respErr } from "@/shared";
import { createMiddleware } from "hono/factory";

const BEARER_PREFIX = "Bearer ";
const API_KEY_PREFIX = "sk_";

export interface Session {
  user: {
    email?: string;
    id: string;
    isAnonymous?: boolean;
  };
}

export interface AuthDependencies {
  getSession: (headers: Headers) => Promise<Session | null>;
  isAnonymousAllowed?: () => boolean;
  validateApiKey: (key: string) => Promise<string | null>;
}

export async function resolveApiKeyUserId(
  headers: Headers,
  validateKey: AuthDependencies["validateApiKey"],
): Promise<string | null> {
  const authorization = headers.get("authorization");
  if (!authorization?.startsWith(BEARER_PREFIX)) {
    return null;
  }

  const token = authorization.slice(BEARER_PREFIX.length).trim();
  if (!token.startsWith(API_KEY_PREFIX)) {
    return null;
  }

  return await validateKey(token);
}

function isSessionAllowed(session: Session, dependencies: AuthDependencies): boolean {
  return !session.user.isAnonymous || (dependencies.isAnonymousAllowed?.() ?? true);
}

function hasCookieHeader(headers: Headers): boolean {
  const cookie = headers.get("cookie");
  return cookie !== null && cookie.trim().length > 0;
}

export function createRequireAuth(dependencies: AuthDependencies) {
  return createMiddleware<{
    Variables: { userId: string; session: Session | null };
  }>(async (c, next) => {
    const headers = c.req.raw.headers;
    // Fast path: pure API-key requests without cookies skip the Better-Auth D1 session lookup.
    // 快速路径：无 Cookie 的纯 API Key 请求跳过 Better-Auth 会话查询，减少 1 次无效 D1 往返。
    if (!hasCookieHeader(headers)) {
      const apiKeyUserId = await resolveApiKeyUserId(headers, dependencies.validateApiKey);
      if (apiKeyUserId) {
        c.set("session", null);
        c.set("userId", apiKeyUserId);
        await next();
        return;
      }
    }

    const session = await dependencies.getSession(headers);
    if (session?.user) {
      if (!isSessionAllowed(session, dependencies)) {
        return c.json(respErr("unauthorized"), 401);
      }
      c.set("session", session);
      c.set("userId", session.user.id);
      await next();
      return;
    }

    const userId = await resolveApiKeyUserId(headers, dependencies.validateApiKey);
    if (userId) {
      c.set("session", null);
      c.set("userId", userId);
      await next();
      return;
    }

    return c.json(respErr("unauthorized"), 401);
  });
}

export function createAuthMiddlewares(dependencies: AuthDependencies) {
  const authMiddleware = createMiddleware<{
    Variables: { session: Session | null };
  }>(async (c, next) => {
    const session = await dependencies.getSession(c.req.raw.headers);
    c.set("session", session && isSessionAllowed(session, dependencies) ? session : null);
    await next();
  });

  const apiKeyAuth = createMiddleware<{
    Variables: { userId: string };
  }>(async (c, next) => {
    const userId = await resolveApiKeyUserId(c.req.raw.headers, dependencies.validateApiKey);
    if (!userId) {
      return c.json(respErr("unauthorized"), 401);
    }

    c.set("userId", userId);
    await next();
  });

  return {
    apiKeyAuth,
    authMiddleware,
    requireAuth: createRequireAuth(dependencies),
  };
}
