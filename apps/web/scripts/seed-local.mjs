// Idempotent local D1 database seed script (`pnpm db:seed`).
// 本地 D1 数据库幂等初始化种子脚本（`pnpm db:seed`），创建默认管理员账号与示例博客数据。

import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hashPassword } from "better-auth/crypto";

const WEB_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SEED_USER_ID = "seed-admin-user";
const SEED_ACCOUNT_ID = "seed-admin-account";
const SEED_EMAIL = process.env.SEED_EMAIL?.trim() || "admin@openstarter.dev";
const SEED_PASSWORD = process.env.SEED_PASSWORD?.trim() || "OpenStarter123!";
const SEED_NAME = "OpenStarter Admin";

function escapeSql(value) {
  return value.replaceAll("'", "''");
}

function buildSeedSql(passwordHash) {
  const email = escapeSql(SEED_EMAIL);
  const name = escapeSql(SEED_NAME);
  const hash = escapeSql(passwordHash);

  const welcomeBody = escapeSql(
    "OpenStarter ships TanStack Start, Hono RPC, Better-Auth, Drizzle D1, and multi-provider billing in one Cloudflare-native monorepo.\n\nUse this local seed post to preview the SSR blog, SEO sitemap, and admin management flows.",
  );
  const d1Body = escapeSql(
    "Local development runs on workerd via @cloudflare/vite-plugin with local D1 storage.\n\nRun `pnpm db:migrate` to apply schema updates and `pnpm -F web db:migrate:prod` to push migrations to Cloudflare D1.",
  );

  return `
INSERT OR IGNORE INTO \`user\` (\`id\`, \`email\`, \`email_verified\`, \`name\`, \`role\`, \`locale\`)
VALUES ('${SEED_USER_ID}', '${email}', 1, '${name}', 'admin', 'en');

INSERT OR IGNORE INTO \`account\` (\`id\`, \`account_id\`, \`provider_id\`, \`user_id\`, \`password\`)
VALUES ('${SEED_ACCOUNT_ID}', '${SEED_USER_ID}', 'credential', '${SEED_USER_ID}', '${hash}');

INSERT OR IGNORE INTO \`taxonomy\` (\`id\`, \`slug\`, \`type\`, \`title\`, \`description\`, \`status\`, \`sort\`, \`user_id\`)
VALUES ('seed-tax-engineering', 'engineering', 'category', 'Engineering', 'Architecture notes and product updates.', 'published', 0, '${SEED_USER_ID}');

INSERT OR IGNORE INTO \`post\` (\`id\`, \`slug\`, \`type\`, \`title\`, \`description\`, \`content\`, \`categories\`, \`author_name\`, \`status\`, \`sort\`, \`user_id\`)
VALUES
  (
    'seed-post-welcome',
    'welcome-to-openstarter',
    'article',
    'Welcome to OpenStarter',
    'Get started with TanStack Start, Hono RPC, Better-Auth, and Cloudflare D1.',
    '${welcomeBody}',
    'engineering',
    '${name}',
    'published',
    0,
    '${SEED_USER_ID}'
  ),
  (
    'seed-post-d1',
    'cloudflare-d1-architecture',
    'article',
    'Running Full-Stack SaaS on Cloudflare D1',
    'How OpenStarter pairs local workerd development with production D1 deployments.',
    '${d1Body}',
    'engineering',
    '${name}',
    'published',
    1,
    '${SEED_USER_ID}'
  );
`.trim();
}

async function main() {
  const passwordHash = await hashPassword(SEED_PASSWORD);
  const tmpSqlPath = join(tmpdir(), `openstarter-seed-${Date.now()}.sql`);

  writeFileSync(tmpSqlPath, buildSeedSql(passwordHash), "utf8");

  try {
    execFileSync(
      "pnpm",
      [
        "exec",
        "wrangler",
        "d1",
        "execute",
        "DB",
        "--local",
        "--persist-to",
        ".wrangler/state",
        "--file",
        tmpSqlPath,
      ],
      { cwd: WEB_DIR, stdio: "inherit" },
    );
  } finally {
    rmSync(tmpSqlPath, { force: true });
  }

  process.stdout.write("\n[seed] 本地演示数据初始化完成（幂等执行）：\n");
  process.stdout.write(`  Admin Email:    ${SEED_EMAIL}\n`);
  process.stdout.write(`  Admin Password: ${SEED_PASSWORD}\n`);
  process.stdout.write("  Preview URLs:   /login | /admin | /blog\n\n");
}

main().catch((error) => {
  process.stderr.write(
    `[seed] 初始化失败: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
