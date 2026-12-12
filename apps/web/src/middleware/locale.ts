import { getLocaleFromRequest } from "@/i18n/server";
import { createMiddleware } from "@tanstack/react-start";

export const localeMiddleware = createMiddleware().server(async ({ next, request }) => {
  return next({ context: { locale: getLocaleFromRequest(request) } });
});
