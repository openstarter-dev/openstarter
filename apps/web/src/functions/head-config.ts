import { createServerFn } from "@tanstack/react-start";

import { getWebConfig, type WebHeadConfig } from "@/config";

export const getWebHeadConfigFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<WebHeadConfig> => {
    const { support } = getWebConfig();
    return { support };
  },
);
