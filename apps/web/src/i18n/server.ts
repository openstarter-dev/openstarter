import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "./index";
import type { SupportedLocale } from "./index";

const LOCALE_COOKIE_NAME = "PARAGLIDE_LOCALE";

function toSupportedLocale(value: string): SupportedLocale | null {
  for (const locale of SUPPORTED_LOCALES) {
    if (locale === value) {
      return locale;
    }
  }
  return null;
}

function normalizeLocale(value: string | null | undefined): SupportedLocale | null {
  if (!value) {
    return null;
  }
  const lower = value.trim().toLowerCase();
  const exact = toSupportedLocale(lower);
  if (exact) {
    return exact;
  }
  const [base] = lower.split("-");
  if (base) {
    return toSupportedLocale(base);
  }
  return null;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseQuality(params: string[]): number {
  for (const param of params) {
    const [key, value] = param.trim().split("=");
    if (key?.trim() === "q") {
      const quality = Number.parseFloat(value ?? "");
      if (Number.isNaN(quality)) {
        return 0;
      }
      return quality;
    }
  }
  return 1;
}

function parsePathname(url: string): string | null {
  try {
    return new URL(url).pathname;
  } catch {
    return null;
  }
}

function getLocaleFromUrl(url: string): SupportedLocale | null {
  const pathname = parsePathname(url);
  if (!pathname) {
    return null;
  }
  const [segment] = pathname.split("/").filter(Boolean);
  return normalizeLocale(segment);
}

function getLocaleFromCookie(cookieHeader: string | null): SupportedLocale | null {
  if (!cookieHeader) {
    return null;
  }
  for (const part of cookieHeader.split(";")) {
    const [rawName, ...rawValue] = part.split("=");
    if (rawName?.trim() !== LOCALE_COOKIE_NAME) {
      continue;
    }
    return normalizeLocale(safeDecode(rawValue.join("=").trim()));
  }
  return null;
}

function getLocaleFromAcceptLanguage(header: string | null): SupportedLocale | null {
  if (!header) {
    return null;
  }
  let best: SupportedLocale | null = null;
  let bestQuality = 0;
  for (const part of header.split(",")) {
    const [rawTag, ...params] = part.trim().split(";");
    const quality = parseQuality(params);
    if (quality <= 0) {
      continue;
    }
    const locale = normalizeLocale(rawTag);
    if (locale && quality > bestQuality) {
      best = locale;
      bestQuality = quality;
    }
  }
  return best;
}

function resolveDefaultLocale(): string {
  const configured = process.env.VITE_DEFAULT_LOCALE?.trim();
  if (configured) {
    return configured;
  }
  return DEFAULT_LOCALE;
}

export function getLocaleFromRequest(request?: Request): string {
  const fallback = resolveDefaultLocale();
  if (!request) {
    return fallback;
  }

  const fromUrl = getLocaleFromUrl(request.url);
  if (fromUrl) {
    return fromUrl;
  }

  const fromCookie = getLocaleFromCookie(request.headers.get("cookie"));
  if (fromCookie) {
    return fromCookie;
  }

  const fromHeader = getLocaleFromAcceptLanguage(request.headers.get("accept-language"));
  if (fromHeader) {
    return fromHeader;
  }

  return fallback;
}
