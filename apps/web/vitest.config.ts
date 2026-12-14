import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      exclude: [
        "**/*.d.ts",
        "**/*.test.{ts,tsx}",
        "**/routeTree.gen.ts",
        "**/test/**",
        "src/i18n/compiled/**",
      ],
      include: ["src/**/*.{ts,tsx}"],
      provider: "v8",
      reporter: ["text", "json-summary"],
      reportsDirectory: "./coverage",
      thresholds: {
        branches: 18,
        functions: 22,
        lines: 28,
        statements: 28,
      },
    },
    projects: [
      {
        plugins: [viteReact()],
        resolve: {
          tsconfigPaths: true,
        },
        test: {
          environment: "jsdom",
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: ["src/api/**"],
          name: "web",
          setupFiles: ["./src/test/setup.ts"],
          testTimeout: 30_000,
        },
      },
      {
        resolve: {
          tsconfigPaths: true,
        },
        test: {
          environment: "node",
          hookTimeout: 30_000,
          include: ["src/api/**/*.test.ts", "*.test.ts"],
          name: "api",
          testTimeout: 30_000,
        },
      },
    ],
  },
});
