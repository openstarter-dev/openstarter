// Bilingual structured copy resolver for marketing landing pages.
// 营销落地页双语结构化文案解析器（基于 @/i18n/runtime 即时切换 EN/中文）。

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

/**
 * Resolve current marketing locale from Paraglide runtime (`zh` or `en`).
 * 从 Paraglide 运行时读取当前语言环境，仅回落到受支持的双语标识。
 */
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
