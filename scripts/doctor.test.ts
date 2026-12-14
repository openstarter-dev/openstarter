// Unit tests for local preflight doctor checks.
// `scripts/doctor.mjs` 单元测试：覆盖文件缺失、占位密钥警告、完整就绪与 Node 版本检查。

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { runDoctorChecks } from "./doctor.mjs";

const tmpDirs: string[] = [];

function makeTmp(): string {
  const dir = mkdtempSync(join(tmpdir(), "doctor-test-"));
  tmpDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tmpDirs.length > 0) {
    rmSync(tmpDirs.pop() as string, { recursive: true, force: true });
  }
});

describe("runDoctorChecks", () => {
  it("空白仓库缺少环境文件与 wrangler.jsonc 时返回 fail", () => {
    const dir = makeTmp();
    const results = runDoctorChecks(dir, { nodeVersion: "v22.0.0" });
    const byId = Object.fromEntries(results.map((r) => [r.id, r.status]));

    expect(byId.node).toBe("ok");
    expect(byId["web-env"]).toBe("fail");
    expect(byId["dev-vars"]).toBe("fail");
    expect(byId["wrangler-config"]).toBe("fail");
    expect(byId["local-d1"]).toBe("warn");
  });

  it("全部文件就绪且包含随机密钥与本地 D1 时全部返回 ok", () => {
    const dir = makeTmp();
    const webDir = join(dir, "apps", "web");
    const d1Dir = join(webDir, ".wrangler", "state", "v3", "d1", "miniflare-D1DatabaseObject");
    mkdirSync(d1Dir, { recursive: true });
    writeFileSync(join(webDir, ".env"), "VITE_APP_URL=http://localhost:3000\n");
    writeFileSync(join(webDir, ".dev.vars"), `BETTER_AUTH_SECRET=${"x".repeat(48)}\n`);
    writeFileSync(join(webDir, "wrangler.jsonc"), "{}\n");
    writeFileSync(join(d1Dir, "db.sqlite"), "");

    const results = runDoctorChecks(dir, { nodeVersion: "v22.0.0" });
    expect(results.every((r) => r.status === "ok")).toBe(true);
  });

  it("BETTER_AUTH_SECRET 仍为占位符时提示 warn，Node 过低时提示 fail", () => {
    const dir = makeTmp();
    const webDir = join(dir, "apps", "web");
    mkdirSync(webDir, { recursive: true });
    writeFileSync(join(webDir, ".env"), "");
    writeFileSync(
      join(webDir, ".dev.vars"),
      "BETTER_AUTH_SECRET=replace-with-a-strong-secret-at-least-32-chars\n",
    );
    writeFileSync(join(webDir, "wrangler.jsonc"), "{}\n");

    const results = runDoctorChecks(dir, { nodeVersion: "v18.19.0" });
    const byId = Object.fromEntries(results.map((r) => [r.id, r.status]));

    expect(byId.node).toBe("fail");
    expect(byId["dev-vars"]).toBe("warn");
  });
});
