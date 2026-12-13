import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      exclude: ["**/*.d.ts", "**/*.test.{ts,tsx}", "**/routeTree.gen.ts", "**/test/**"],
      include: ["apps/*/src/**/*.{ts,tsx}"],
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
      "scripts/vitest.config.ts",
    ],
  },
});
