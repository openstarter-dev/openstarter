import { getServerSessionFn } from "@/functions/session";
import { authClient } from "@/lib/auth-client";

export type ServerSession = Awaited<ReturnType<typeof getServerSessionFn>>;

interface CachedSessionState {
  data?: {
    session?: { expiresAt?: Date | string | number };
  } | null;
}

function isUnexpired(data: NonNullable<CachedSessionState["data"]>): boolean {
  const expiresAt = data.session?.expiresAt;
  if (!expiresAt) {
    return true;
  }
  const timestamp = expiresAt instanceof Date ? expiresAt.getTime() : new Date(expiresAt).getTime();
  return Number.isFinite(timestamp) ? timestamp > Date.now() : true;
}

function readCachedSession(): ServerSession | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }
  const atom = authClient.$store.atoms.session as unknown as {
    get(): CachedSessionState | undefined;
  };
  const data = atom.get()?.data;
  if (!data || !isUnexpired(data)) {
    return undefined;
  }
  return { data, error: null } as ServerSession;
}

export async function resolveSession(): Promise<ServerSession> {
  const cached = readCachedSession();
  if (cached) {
    return cached;
  }

  const session = await getServerSessionFn();
  if (session.data) {
    authClient.hydrateSession(session.data as Parameters<typeof authClient.hydrateSession>[0]);
  }
  return session;
}
