// Local development environment preflight checker (`pnpm doctor`).
// 本地开发环境自检脚本（`pnpm doctor`），快速定位 Node 版本、环境文件、密钥与本地 D1 迁移缺失。

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MIN_NODE_MAJOR = 20;
const SECRET_PLACEHOLDER = "replace-with-a-strong-secret-at-least-32-chars";
const LOCAL_D1_REL = join(
  "apps",
  "web",
  ".wrangler",
  "state",
  "v3",
  "d1",
  "miniflare-D1DatabaseObject",
);

/**
 * Parse a key's value from a dotenv-formatted string.
 * 从 dotenv 格式文本中解析指定键的取值。
 * @param {string} content
 * @param {string} key
 * @returns {string | undefined}
 */
function readEnvValue(content, key) {
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    if (line.slice(0, eqIndex).trim() !== key) continue;
    return line
      .slice(eqIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
  }
  return undefined;
}

function checkNodeVersion(nodeVersion) {
  const major = Number.parseInt(nodeVersion.replace(/^v/, "").split(".")[0] ?? "0", 10);
  if (Number.isFinite(major) && major >= MIN_NODE_MAJOR) {
    return { id: "node", status: "ok", message: `Node.js ${nodeVersion}` };
  }
  return {
    id: "node",
    status: "fail",
    message: `Node.js ${nodeVersion} (< v${MIN_NODE_MAJOR})`,
    hint: `请升级到 Node.js >= ${MIN_NODE_MAJOR}`,
  };
}

function checkRequiredFile(rootDir, id, relPath, hint) {
  if (existsSync(join(rootDir, relPath))) {
    return { id, status: "ok", message: `${relPath} 已就绪` };
  }
  return { id, status: "fail", message: `缺少 ${relPath}`, hint };
}

function checkDevVarsSecret(rootDir) {
  const relPath = join("apps", "web", ".dev.vars");
  const fullPath = join(rootDir, relPath);
  if (!existsSync(fullPath)) {
    return {
      id: "dev-vars",
      status: "fail",
      message: `缺少 ${relPath}`,
      hint: "运行 pnpm env:init",
    };
  }

  const secret = readEnvValue(readFileSync(fullPath, "utf8"), "BETTER_AUTH_SECRET");
  if (!secret) {
    return {
      id: "dev-vars",
      status: "fail",
      message: `${relPath} 中 BETTER_AUTH_SECRET 为空`,
      hint: "填入 >= 32 字符的随机密钥，或运行 pnpm env:init --force",
    };
  }
  if (secret === SECRET_PLACEHOLDER) {
    return {
      id: "dev-vars",
      status: "warn",
      message: `${relPath} 仍使用默认占位 BETTER_AUTH_SECRET`,
      hint: "建议替换为随机密钥（openssl rand -base64 48）",
    };
  }
  return { id: "dev-vars", status: "ok", message: `${relPath} 与 BETTER_AUTH_SECRET 已就绪` };
}

function checkLocalD1(rootDir) {
  const d1Dir = join(rootDir, LOCAL_D1_REL);
  if (!existsSync(d1Dir)) {
    return {
      id: "local-d1",
      status: "warn",
      message: "本地 D1 数据库尚未初始化",
      hint: "运行 pnpm db:migrate",
    };
  }
  const hasDb = readdirSync(d1Dir).some(
    (file) => file.endsWith(".sqlite") && file !== "metadata.sqlite",
  );
  if (!hasDb) {
    return {
      id: "local-d1",
      status: "warn",
      message: "未检测到本地 D1 SQLite 文件",
      hint: "运行 pnpm db:migrate",
    };
  }
  return { id: "local-d1", status: "ok", message: "本地 D1 数据库已初始化" };
}

/**
 * Run all local environment preflight checks and return structured statuses.
 * 执行全部本地开发环境检查并返回结构化状态列表。
 * @param {string} rootDir
 * @param {{ nodeVersion?: string }} [opts]
 */
export function runDoctorChecks(rootDir, opts = {}) {
  const nodeVersion = opts.nodeVersion ?? process.version;
  return [
    checkNodeVersion(nodeVersion),
    checkRequiredFile(rootDir, "web-env", join("apps", "web", ".env"), "运行 pnpm env:init"),
    checkDevVarsSecret(rootDir),
    checkRequiredFile(
      rootDir,
      "wrangler-config",
      join("apps", "web", "wrangler.jsonc"),
      "运行 pnpm env:init",
    ),
    checkLocalD1(rootDir),
  ];
}

const STATUS_BADGE = {
  ok: "✓",
  warn: "!",
  fail: "✗",
};

const main = () => {
  process.stdout.write("[doctor] 检查本地开发前置条件…\n");
  const results = runDoctorChecks(ROOT_DIR);

  for (const item of results) {
    const suffix = item.hint ? `  → ${item.hint}` : "";
    process.stdout.write(`  ${STATUS_BADGE[item.status]} ${item.message}${suffix}\n`);
  }

  const hasFailure = results.some((item) => item.status === "fail");
  process.stdout.write(
    hasFailure
      ? "\n[doctor] 存在阻塞项，请按提示修复后再启动。\n"
      : "\n[doctor] 本地环境检查通过，可运行 pnpm dev:web 启动。\n",
  );
  if (hasFailure) {
    process.exitCode = 1;
  }
};

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isDirectRun) {
  main();
}
