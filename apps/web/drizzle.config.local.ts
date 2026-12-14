// Local development Drizzle Kit configuration for SQLite migration generation and local D1 inspection.
// 本地开发 Drizzle Kit 配置：用于生成 SQLite 迁移文件及在本地 D1 文件存在时连接 Drizzle Studio / 本地检查。
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "drizzle-kit";

const LOCAL_D1_DIR = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject";

// Locate the first miniflare D1 SQLite database file (excluding Wrangler metadata DB) when initialized.
// 查找已初始化的本地 miniflare D1 SQLite 数据库文件（排除 Wrangler 元数据文件），未初始化时返回 undefined。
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
