import { getLocale } from "@/i18n/runtime";
import { Layers } from "@/lib/icons";

import { EN_MARKETING_BUNDLE } from "./content-en";
import { ZH_MARKETING_BUNDLE } from "./content-zh";
import type {
  CtaCopy,
  FeaturesCopy,
  FooterCopy,
  HeaderCopy,
  HeroCopy,
  MarketingLocale,
  MarketingLocaleBundle,
  StackCopy,
} from "./types";

const COPY_BY_LOCALE: Record<MarketingLocale, MarketingLocaleBundle> = {
  en: EN_MARKETING_BUNDLE,
  zh: ZH_MARKETING_BUNDLE,
};

export function resolveMarketingLocale(): MarketingLocale {
  return getLocale() === "zh" ? "zh" : "en";
}

export function getHeaderCopy(locale: MarketingLocale): HeaderCopy {
  return COPY_BY_LOCALE[locale].header;
}

export function getHeroCopy(locale: MarketingLocale): HeroCopy {
  return COPY_BY_LOCALE[locale].hero;
}

export function getStackCopy(locale: MarketingLocale): StackCopy {
  return COPY_BY_LOCALE[locale].stack;
}

export function getFeaturesCopy(locale: MarketingLocale): FeaturesCopy {
  return COPY_BY_LOCALE[locale].features;
}

export function getCtaCopy(locale: MarketingLocale): CtaCopy {
  return COPY_BY_LOCALE[locale].cta;
}

export function getFooterCopy(locale: MarketingLocale): FooterCopy {
  return COPY_BY_LOCALE[locale].footer;
}

export { Layers };
export type * from "./types";
