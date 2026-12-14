// scripts/setup-env.mjs —— 一键初始化环境变量文件（新用户快速启动第一步）。
//
// 用法：
//   pnpm env:init             # 扫描根与 apps/* 下的环境/Wrangler 模板，缺失则复制
//   pnpm env:init --force     # 覆盖已存在的文件（默认跳过，绝不覆盖用户已有配置）
//
// 行为：
//   - .env.example → .env（根及 apps/*）
//   - apps/*/.dev.vars.example → apps/*/.dev.vars（本地 workerd 运行时变量覆盖）
//   - apps/*/wrangler.example.jsonc → apps/*/wrangler.jsonc（Cloudflare Workers 配置）
//   - apps/web/.env 是全仓库唯一 env 事实源：VITE_APP_URL 以及
//     BETTER_AUTH_SECRET 等都在这里维护，不再有根 .env
//     （生产取值见 apps/web/.env.production.example，不被本脚本自动复制）
//   - 同次初始化中为 .env 与 .dev.vars 共享同一随机生成的 BETTER_AUTH_SECRET
//   - 已存在的文件默认跳过并提示，保证重复执行是幂等安全的
//   - 结束后打印后续步骤（doctor / db:migrate / dev:web）
//
// 零额外依赖：参数解析用 node:util parseArgs，随机密钥用 node:crypto。

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** apps/web/.env.example 中的密钥占位符（见该文件 `BETTER_AUTH_SECRET` 分段注释）。 */
const SECRET_PLACEHOLDER = "replace-with-a-strong-secret-at-least-32-chars";

/**
 * 生成 Better-Auth 密钥（base64，48 字节 ≈ 64 字符，满足 ≥32 字符要求）。
 * 独立导出以便测试。
 */
export function renderSecret() {
  return randomBytes(48).toString("base64");
}

/**
 * 从模板内容物化出最终 .env 内容：占位密钥替换为随机生成的真实密钥，其余原样保留。
 * 纯函数，便于单测。
 * @param {string} content .env.example 的原始内容
 * @param {{ secret?: string }} [opts] 测试注入固定密钥
 */
export function materializeContent(content, opts = {}) {
  const secret = opts.secret ?? renderSecret();
  return content.split(SECRET_PLACEHOLDER).join(secret);
}

const APP_TEMPLATE_PAIRS = [
  { exampleName: ".env.example", targetName: ".env" },
  { exampleName: ".dev.vars.example", targetName: ".dev.vars" },
  { exampleName: "wrangler.example.jsonc", targetName: "wrangler.jsonc" },
];

/**
 * 扫描根目录与 apps/* 下所有配置模板（.env.example / .dev.vars.example / wrangler.example.jsonc），
 * 返回 { example, target, rel } 列表。
 * Discover starter templates under root and `apps/*`.
 * @param {string} rootDir 仓库根目录
 */
export function discoverExamples(rootDir) {
  const entries = [];
  const rootExample = join(rootDir, ".env.example");
  if (existsSync(rootExample)) {
    entries.push({ example: rootExample, target: join(rootDir, ".env"), rel: ".env" });
  }

  const appsDir = join(rootDir, "apps");
  if (existsSync(appsDir)) {
    for (const name of readdirSync(appsDir, { withFileTypes: true })) {
      if (!name.isDirectory()) continue;
      for (const { exampleName, targetName } of APP_TEMPLATE_PAIRS) {
        const example = join(appsDir, name.name, exampleName);
        if (!existsSync(example)) continue;
        entries.push({
          example,
          target: join(appsDir, name.name, targetName),
          rel: join("apps", name.name, targetName),
        });
      }
    }
  }
  return entries;
}

/**
 * 执行复制：已存在且未指定 force 时跳过；同次运行共享同一随机 BETTER_AUTH_SECRET。
 * Copy missing template files idempotently; share one generated BETTER_AUTH_SECRET across targets.
 * @param {string} rootDir 仓库根目录
 * @param {{ force?: boolean, secret?: string, log?: (msg: string) => void }} [opts]
 * @returns {{ created: string[], skipped: string[] }}
 */
export function copyEnvFiles(rootDir, opts = {}) {
  const {
    force = false,
    secret = renderSecret(),
    log = (msg) => process.stdout.write(`${msg}\n`),
  } = opts;
  const created = [];
  const skipped = [];

  for (const { example, target, rel } of discoverExamples(rootDir)) {
    if (existsSync(target) && !force) {
      skipped.push(rel);
      log(`  ↷ 跳过 ${rel}（已存在；如需覆盖请加 --force）`);
      continue;
    }
    const content = materializeContent(readFileSync(example, "utf8"), { secret });
    writeFileSync(target, content);
    created.push(rel);
    log(
      `  ✓ 创建 ${rel}${content.includes("BETTER_AUTH_SECRET") ? "（已自动生成 BETTER_AUTH_SECRET）" : ""}`,
    );
  }

  return { created, skipped };
}

/**
 * 打印后续步骤提示。
 * Render quick-start next steps after initialization.
 * @param {{ created: string[], skipped: string[] }} result
 */
export function renderNextSteps(result) {
  const lines = [
    "",
    "后续步骤：",
    "  1. pnpm install",
    "  2. 按需编辑 apps/web/.env 与 apps/web/.dev.vars（留空的功能保持安全关闭）",
    "  3. pnpm doctor        # 检查本地开发前置条件",
  ];
  const hasWebFiles =
    result.created.some((p) => p.startsWith(join("apps", "web"))) ||
    result.skipped.some((p) => p.startsWith(join("apps", "web")));
  if (hasWebFiles) {
    lines.push("  4. pnpm db:migrate    # 将迁移应用到本地 D1 数据库");
    lines.push("  5. pnpm db:seed       # （可选）初始化管理员账号与示例博客");
    lines.push("  6. pnpm dev:web       # 启动 Web 前后端服务");
  } else {
    lines.push("  4. pnpm dev:web");
  }
  lines.push("");
  return lines.join("\n");
}

const main = () => {
  const { values } = parseArgs({
    options: { force: { type: "boolean", default: false } },
  });

  process.stdout.write("[setup-env] 初始化环境变量文件…\n");
  const result = copyEnvFiles(ROOT_DIR, { force: values.force });
  process.stdout.write(renderNextSteps(result));
};

// 作为脚本直接执行时才运行 main（被单测 import 时不产生副作用）。
const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isDirectRun) {
  main();
}
