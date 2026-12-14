import { Building2, Rocket, Sparkles } from "@/lib/icons";
import type { LucideIcon } from "@/lib/icons";
import type { MarketingLocale } from "./content";

export type PricingCheckout = {
  productId: string;
  amount: number;
  currency: string;
  type: "one-time" | "subscription";
  planName?: string;
  interval?: "day" | "week" | "month" | "year";
  intervalCount?: number;
  credits?: number;
  creditsValidDays?: number;
};

export type PricingCta =
  | { kind: "link"; label: string; to: "/login" }
  | { kind: "checkout"; label: string; checkout: PricingCheckout };

export type PricingTier = {
  id: "starter" | "pro" | "enterprise";
  name: string;
  icon: LucideIcon;
  priceMonthly: number | "custom";
  description: string;
  features: string[];
  cta: PricingCta;
  highlight?: boolean;
};

const PRO_CHECKOUT: PricingCheckout = {
  productId: "pro_monthly",
  amount: 2900,
  currency: "usd",
  type: "subscription",
  planName: "Pro",
  interval: "month",
  intervalCount: 1,
  credits: 50_000,
};

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "starter",
    name: "Starter",
    icon: Rocket,
    priceMonthly: 0,
    description: "For solo builders validating and shipping their first SaaS.",
    features: ["Full auth & RBAC flows", "Up to 1K MAU", "Local D1 & community support"],
    cta: { kind: "link", label: "Get started", to: "/login" },
  },
  {
    id: "pro",
    name: "Pro",
    icon: Sparkles,
    priceMonthly: 29,
    description: "Everything you need to monetize and grow a real business.",
    features: [
      "50,000 monthly credits included",
      "Multi-provider billing & webhooks",
      "Referral & FIFO credit ledger",
      "Priority email support",
    ],
    cta: {
      kind: "checkout",
      label: "Start Pro plan",
      checkout: PRO_CHECKOUT,
    },
    highlight: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    icon: Building2,
    priceMonthly: "custom",
    description: "Scale-grade controls, custom SLAs, and dedicated onboarding.",
    features: [
      "Unlimited MAU & seats",
      "Custom OAuth / SSO",
      "Dedicated architecture review",
      "SLA & DPA",
    ],
    cta: { kind: "link", label: "Contact sales", to: "/login" },
  },
];

// Localized pricing section copy & tiers for EN/ZH switching.
// 中英文定价区块文案与方案列表，复用同一 pro_monthly 结账配置确保后端一致性。
export function getLocalizedPricingCopy(locale: MarketingLocale) {
  if (locale === "zh") {
    return {
      eyebrow: "透明定价",
      title: "简单清晰的方案，随业务同步扩展",
      subtitle: "免费起步验证想法，按需升级解锁更高配额与多通道商业化能力。",
      popularBadge: "最受欢迎",
      freeLabel: "免费",
      customLabel: "定制方案",
      perMonthSuffix: "/ 月",
      processingLabel: "正在跳转支付...",
      checkoutErrorMissingOrder: "创建支付失败：缺少订单号",
      checkoutErrorGeneric: "发起支付失败，请稍后重试",
      tiers: [
        {
          id: "starter",
          name: "入门版 Starter",
          icon: Rocket,
          priceMonthly: 0,
          description: "适合独立开发者快速验证想法与上线首个产品。",
          features: ["完整认证与 RBAC 权限体系", "最高 1,000 月活用户", "本地 D1 开发与社区支持"],
          cta: { kind: "link", label: "免费开始", to: "/login" },
        },
        {
          id: "pro",
          name: "专业版 Pro",
          icon: Sparkles,
          priceMonthly: 29,
          description: "面向正式商业化产品，涵盖支付、积分与返佣全套能力。",
          features: [
            "每月包含 50,000 积分额度",
            "多通道支付与 Webhook 闭环",
            "推广返佣与 FIFO 积分账本",
            "优先邮件技术支持",
          ],
          cta: {
            kind: "checkout",
            label: "订阅专业版",
            checkout: PRO_CHECKOUT,
          },
          highlight: true,
        },
        {
          id: "enterprise",
          name: "企业版 Enterprise",
          icon: Building2,
          priceMonthly: "custom",
          description: "面向大型团队的高并发保障、专属支持与定制交付。",
          features: [
            "无限月活与团队席位",
            "定制 OAuth / 企业单点登录",
            "专属架构咨询支持",
            "SLA 服务协议与 DPA",
          ],
          cta: { kind: "link", label: "联系销售", to: "/login" },
        },
      ] satisfies PricingTier[],
    };
  }

  return {
    eyebrow: "Transparent Pricing",
    title: "Simple pricing that scales with you",
    subtitle: "Start free to validate your idea, upgrade when you are ready for production volume.",
    popularBadge: "Most popular",
    freeLabel: "Free",
    customLabel: "Custom",
    perMonthSuffix: "/ mo",
    processingLabel: "Redirecting...",
    checkoutErrorMissingOrder: "Checkout failed: missing order number",
    checkoutErrorGeneric: "Checkout failed",
    tiers: PRICING_TIERS,
  };
}
