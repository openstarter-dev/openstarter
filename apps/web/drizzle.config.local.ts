import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "drizzle-kit";

const LOCAL_D1_DIR = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject";

function findLocalD1SqliteUrl(): string | undefined {
  if (!existsSync(LOCAL_D1_DIR)) {
    return undefined;
  }

  const dbFile = readdirSync(LOCAL_D1_DIR).find(
    (file) => file.endsWith(".sqlite") && file !== "metadata.sqlite",
  );
  return dbFile ? join(LOCAL_D1_DIR, dbFile) : undefined;
}

const baseConfig = {
  schema: "./src/api/db/schema.ts",
  out: "./src/api/db/migrations/sqlite",
  dialect: "sqlite",
} as const;

const localDbUrl = findLocalD1SqliteUrl();

export default localDbUrl
  ? defineConfig({
      ...baseConfig,
      dbCredentials: { url: localDbUrl },
    })
  : defineConfig(baseConfig);
