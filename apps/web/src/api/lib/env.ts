async function tryGetCloudflareEnv(): Promise<Record<string, unknown> | undefined> {
  try {
    const mod = await import(/* @vite-ignore */ "cloudflare:workers");
    return mod.env as unknown as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

const cloudflareEnv = await tryGetCloudflareEnv();

export const env: Record<string, unknown> = (cloudflareEnv ?? {}) as Record<string, unknown>;

export function readEnv(key: string): string {
  const fromCf = env[key];
  if (typeof fromCf === "string") {
    return fromCf.trim();
  }

  const fromProcess = typeof process !== "undefined" ? process.env[key] : undefined;
  return typeof fromProcess === "string" ? fromProcess.trim() : "";
}

export function readBooleanEnv(key: string, defaultValue = false): boolean {
  const raw = readEnv(key).toLowerCase();
  if (raw === "") {
    return defaultValue;
  }
  if (raw === "true" || raw === "1") {
    return true;
  }
  if (raw === "false" || raw === "0") {
    return false;
  }
  return defaultValue;
}

export function readPositiveNumberEnv(key: string, defaultValue: number): number {
  const raw = readEnv(key);
  if (raw === "") {
    return defaultValue;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : defaultValue;
}

export function readIntEnv(key: string, defaultValue: number): number {
  const raw = readEnv(key);
  if (raw === "") {
    return defaultValue;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? defaultValue : parsed;
}
