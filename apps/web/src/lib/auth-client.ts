import { apiKeyClient } from "@better-auth/api-key/client";
import { passkeyClient } from "@better-auth/passkey/client";
import {
  adminClient,
  anonymousClient,
  emailOTPClient,
  magicLinkClient,
  oneTapClient,
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { createAuthClient as createBaseAuthClient } from "better-auth/react";
import { platformAc, platformRoles } from "@/shared/rbac";
import { localizeUrl } from "@/i18n/runtime";
import { DEFAULT_APP_URL } from "@/shared/constants";

import { getWebConfig, type WebAuthConfig } from "@/config";

const serverBaseURL =
  typeof window === "undefined"
    ? (process.env.VITE_APP_URL?.trim() || DEFAULT_APP_URL).replace(/\/+$/, "")
    : undefined;

function goToTwoFactor() {
  window.location.href = localizeUrl(`${window.location.origin}/two-factor`).href;
}

export const authClient = createBaseAuthClient({
  ...(serverBaseURL ? { baseURL: serverBaseURL } : {}),
  plugins: [
    passkeyClient(),
    magicLinkClient(),
    emailOTPClient(),
    twoFactorClient({ onTwoFactorRedirect: goToTwoFactor }),
    anonymousClient(),
    adminClient({ ac: platformAc, roles: platformRoles }),
    apiKeyClient(),
    organizationClient(),
  ],
});

type AuthClient = typeof authClient;
export type OneTapAction = ReturnType<ReturnType<typeof oneTapClient>["getActions"]>["oneTap"];
type AuthClientWithOneTap = AuthClient & { oneTap: OneTapAction };

let oneTapClientInstance: AuthClientWithOneTap | null = null;

export const isOneTapEnabled = (auth: WebAuthConfig = getWebConfig().auth): boolean =>
  Boolean(auth.googleEnabled && auth.googleOneTapEnabled && auth.googleClientId);

export const getOneTapAuthClient = (
  auth: WebAuthConfig = getWebConfig().auth,
): AuthClientWithOneTap | null => {
  if (!isOneTapEnabled(auth)) {
    return null;
  }
  const clientId: string = auth.googleClientId;
  if (!oneTapClientInstance) {
    oneTapClientInstance = createBaseAuthClient({
      ...(serverBaseURL ? { baseURL: serverBaseURL } : {}),
      plugins: [
        passkeyClient(),
        magicLinkClient(),
        emailOTPClient(),
        twoFactorClient({ onTwoFactorRedirect: goToTwoFactor }),
        anonymousClient(),
        adminClient({ ac: platformAc, roles: platformRoles }),
        apiKeyClient(),
        organizationClient(),
        oneTapClient({ clientId }),
      ],
    }) as unknown as AuthClientWithOneTap;
  }
  return oneTapClientInstance;
};

export { oneTapClient };
