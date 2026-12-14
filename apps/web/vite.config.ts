import { cloudflare } from "@cloudflare/vite-plugin";
import { createParaglidePlugin } from "./src/i18n/paraglide";
import mdx from "@mdx-js/rollup";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const tslibEsm = "tslib/tslib.es6.js";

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
    cloudflare({ viteEnvironment: { name: "ssr" } }),
  ],
});
