import { cloudflare } from "@cloudflare/vite-plugin";
import { createParaglidePlugin } from "@openstarter/i18n-web/paraglide";
import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const tslibEsm = "tslib/tslib.es6.js";

// `cloudflare:*` are workerd platform builtins: neither vite's
// `environments.ssr.resolve.builtins` (set by the cloudflare plugin) nor
// rolldownOptions.external reach the resolver during `vite build`, so force
// external via a shared resolveId plugin factory. The import stays in the bundle
// and workerd resolves it natively at runtime.
// cloudflare:* 是 workerd 平台内建模块：vite build 时 resolve.builtins 与
// rolldownOptions.external 都到不了解析器，通过统一的 resolveId 插件工厂强制
// external——import 原样保留，运行时由 workerd 原生解析。
const createExternalizeCloudflareBuiltinsPlugin = (scopeToSsr: boolean) => ({
  name: "externalize-cloudflare-builtins",
  resolveId(this: { environment?: { name?: string } }, id: string) {
    if (scopeToSsr && this.environment?.name !== "ssr") {
      return null;
    }
    if (id.startsWith("cloudflare:")) {
      return { id, external: true } as const;
    }
    return null;
  },
});

export default defineConfig({
  server: {
    port: 3000,
  },
  environments: {
    ssr: {
      build: {
        rolldownOptions: {
          plugins: [createExternalizeCloudflareBuiltinsPlugin(false)],
        },
      },
    },
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      tslib: tslibEsm,
    },
  },
  plugins: [
    { enforce: "pre", ...mdx({ providerImportSource: "@mdx-js/react" }) },
    createExternalizeCloudflareBuiltinsPlugin(true),
    tailwindcss(),
    createParaglidePlugin({
      outputStructure: "message-modules",
      cookieName: "PARAGLIDE_LOCALE",
      strategy: ["url", "cookie", "baseLocale"],
      urlPatterns: [
        {
          pattern: "/api/:path(.*)?",
          localized: [
            ["en", "/api/:path(.*)?"],
            ["zh", "/api/:path(.*)?"],
          ],
        },
        {
          pattern: "/",
          localized: [
            ["zh", "/zh"],
            ["en", "/"],
          ],
        },
        {
          pattern: "/:path(.*)?",
          localized: [
            ["zh", "/zh/:path(.*)?"],
            ["en", "/:path(.*)?"],
          ],
        },
      ],
    }),
    tanstackStart(),
    viteReact(),
    // AFTER tanstackStart: Vite merges plugin `environments` config shallowly,
    // so the last plugin wins — cloudflare must come last for its ssr
    // `resolve.builtins` (cloudflare:* modules) to survive the merge.
    // 必须放在 tanstackStart 之后：Vite 对插件 environments 配置是浅合并、后
    // 者胜出——cloudflare 的 ssr resolve.builtins（cloudflare:* 模块）需要它
    // 最后合并才能保留。
    cloudflare({ viteEnvironment: { name: "ssr" } }),
  ],
});
