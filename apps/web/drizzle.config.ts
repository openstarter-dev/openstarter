// Production Drizzle Kit configuration targeting Cloudflare D1 via d1-http.
// 生产环境 Drizzle Kit 配置：通过 d1-http 驱动直连云端 Cloudflare D1。
import { defineConfig } from "drizzle-kit";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name} for the production drizzle-kit config.`,
    );
  }
  return value;
}

export default defineConfig({
  schema: "./src/api/db/schema.ts",
  out: "./src/api/db/migrations/sqlite",
  dialect: "sqlite",
  driver: "d1-http",
  dbCredentials: {
    accountId: requireEnv("CLOUDFLARE_ACCOUNT_ID"),
    databaseId: requireEnv("CLOUDFLARE_DATABASE_ID"),
    token: requireEnv("CLOUDFLARE_API_TOKEN"),
  },
});
