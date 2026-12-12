import { passkeyClient } from "@better-auth/passkey/client";
import {
  anonymousClient,
  emailOTPClient,
  magicLinkClient,
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import type { CookieReader } from "./session";
import { readSessionToken } from "./session";

export function createExtensionAuthClient(origin: string, cookieReader: CookieReader) {
  return createAuthClient({
    baseURL: origin,
    fetchOptions: {
      auth: {
        token: () => readSessionToken(origin, cookieReader).then((t) => t ?? ""),
        type: "Bearer",
      },
    },
    plugins: [
      passkeyClient(),
      magicLinkClient(),
      emailOTPClient(),
      twoFactorClient(),
      anonymousClient(),
      organizationClient(),
    ],
  });
}
