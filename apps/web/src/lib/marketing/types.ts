// Type definitions for marketing landing page copy and layout data.
// 营销落地页文案与区块数据结构类型定义。

import type { LucideIcon } from "@/lib/icons";

export type MarketingLocale = "en" | "zh";

export type MarketingNavLink = {
  hash?: string;
  label: string;
  to: "/" | "/pricing" | "/blog";
};

export interface HeaderCopy {
  closeMenu: string;
  dashboard: string;
  menuTitle: string;
  navLinks: readonly MarketingNavLink[];
  openMenu: string;
  signIn: string;
  signUp: string;
}

export type HeroPreviewTabId = "rpc" | "auth" | "platforms";

export interface HeroPreviewMetric {
  label: string;
  value: string;
  hint: string;
}

export interface HeroPreviewModuleItem {
  name: string;
  status: string;
  detail: string;
}

export interface HeroPreviewPlatformItem {
  name: string;
  stack: string;
  endpoint: string;
}

export interface HeroCopy {
  badge: string;
  titlePrefix: string;
  titleHighlight: string;
  titleSuffix: string;
  subtitle: string;
  primaryCtaGuest: string;
  primaryCtaAuthed: string;
  secondaryCta: string;
  highlights: readonly string[];
  previewCommand: string;
  previewCopiedToast: string;
  previewTabs: readonly {
    id: HeroPreviewTabId;
    label: string;
    path: string;
  }[];
  rpcSnippetTitle: string;
  rpcSnippetLines: readonly string[];
  rpcMetrics: readonly HeroPreviewMetric[];
  authModules: readonly HeroPreviewModuleItem[];
  platformItems: readonly HeroPreviewPlatformItem[];
}

export interface StackStep {
  step: string;
  title: string;
  command: string;
  description: string;
}

export interface StackCopy {
  eyebrow: string;
  title: string;
  subtitle: string;
  badges: readonly string[];
  steps: readonly StackStep[];
}

export interface FeatureItem {
  icon: LucideIcon;
  tag: string;
  title: string;
  description: string;
}

export interface FeaturesCopy {
  eyebrow: string;
  title: string;
  subtitle: string;
  items: readonly FeatureItem[];
}

export interface CtaCopy {
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryGuest: string;
  primaryAuthed: string;
  secondary: string;
}

export interface FooterCopy {
  tagline: string;
  productTitle: string;
  resourcesTitle: string;
  connectTitle: string;
  productLinks: readonly MarketingNavLink[];
  resourceLinks: readonly { label: string; to: "/blog" | "/privacy" | "/terms" }[];
  rights: string;
}

export interface MarketingLocaleBundle {
  header: HeaderCopy;
  hero: HeroCopy;
  stack: StackCopy;
  features: FeaturesCopy;
  cta: CtaCopy;
  footer: FooterCopy;
}
