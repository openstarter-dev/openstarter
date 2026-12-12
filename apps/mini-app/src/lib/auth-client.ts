import { createAuthClient } from "better-auth/client";
import { createTaroFetch } from "@/services/taro-fetch";
import { getToken } from "@/utils/storage";
import { getApiBaseUrl } from "./env";

export const authClient = createAuthClient({
  baseURL: getApiBaseUrl(),
  fetchOptions: {
    customFetchImpl: createTaroFetch(),
    auth: {
      type: "Bearer",
      token: () => getToken() || "",
    },
  },
});
