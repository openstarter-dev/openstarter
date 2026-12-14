import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { paraglideVitePlugin } from "@inlang/paraglide-js";

export const inlangProjectPath = fileURLToPath(new URL("../../project.inlang", import.meta.url));

export const compiledOutdir = fileURLToPath(new URL("./compiled", import.meta.url));

export type ParaglidePluginOptions = Omit<
  Parameters<typeof paraglideVitePlugin>[0],
  "project" | "outdir"
>;

const urlPatternPolyfillId = "@inlang/paraglide-js/urlpattern-polyfill";
const urlPatternPolyfillPath = createRequire(import.meta.url).resolve(urlPatternPolyfillId);

const urlPatternPolyfillPlugin = {
  name: "openstarter:paraglide-urlpattern-polyfill",
  enforce: "pre" as const,
  resolveId(source: string) {
    return source === urlPatternPolyfillId ? urlPatternPolyfillPath : null;
  },
};

export function createParaglidePlugin(options: ParaglidePluginOptions) {
  return [
    paraglideVitePlugin({ project: inlangProjectPath, outdir: compiledOutdir, ...options }),
    urlPatternPolyfillPlugin,
  ];
}
