// Vitest project config for cli.
// cli 的 Vitest 子工程配置。
import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    name: "cli",
  },
});
