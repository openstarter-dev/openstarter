import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      exclude: [
        "**/*.d.ts",
        "**/*.test.{ts,tsx}",
        "**/routeTree.gen.ts",
        "**/test/**",
        // Exclude pure presentational UI primitive packages from coverage gate.
        // 从覆盖率门禁中排除纯展示型 UI 组件包，避免稀释核心业务路径覆盖率统计。
        "packages/ui/**",
      ],
      include: [
        "apps/*/src/**/*.{ts,tsx}",
        "packages/*/src/**/*.{ts,tsx}",
        "packages/*/*/src/**/*.{ts,tsx}",
      ],
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      reportsDirectory: "./coverage",
      thresholds: {
        branches: 10,
        functions: 10,
        lines: 10,
        statements: 10,
      },
    },
    projects: [
      "apps/web/vitest.config.ts",
      "apps/cli/vitest.config.ts",
      "apps/extension/vitest.config.ts",
      "apps/desktop/vitest.config.ts",
      "apps/mobile/vitest.config.ts",
      "apps/mini-app/vitest.config.ts",
      "packages/*/vitest.config.ts",
      "packages/*/*/vitest.config.ts",
      "scripts/vitest.config.ts",
    ],
  },
});
