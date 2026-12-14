import type { MarketingLocale } from "./content";

export type FaqEntry = {
  question: string;
  answer: string;
};

export const FAQ_ENTRIES: FaqEntry[] = [
  {
    question: "What tech stack does openstarter use?",
    answer:
      "TanStack Start + React on the web, Hono RPC for the /api/* backend, Drizzle ORM on Cloudflare D1, Better-Auth for sessions/OAuth/2FA, and Tailwind CSS v4 with shadcn/ui.",
  },
  {
    question: "Which payment providers are built in?",
    answer:
      "Stripe, PayPal, Alipay, WeChat Pay, plus RevenueCat webhooks for mobile IAP. Each provider sits behind a unified PaymentManager abstraction.",
  },
  {
    question: "Do I need an external database to run locally?",
    answer:
      "No. Local development runs in workerd via @cloudflare/vite-plugin with local D1 storage. Run pnpm db:migrate once and you are ready to go.",
  },
  {
    question: "How do the other client apps connect to the backend?",
    answer:
      "Desktop (Electron), Mobile (Expo), Extension (WXT), CLI, and Mini-App (Taro) are pre-wired in this monorepo and share the same /api/* backend powered by apps/web.",
  },
  {
    question: "Can I customize pricing tiers and billing rules?",
    answer:
      "Yes. Product catalogs live in apps/web/src/api/modules/billing/products.ts, and credit gifts or referral BPS rates are configured directly via environment variables.",
  },
  {
    question: "Can I use this for commercial projects?",
    answer:
      "Yes. All business logic lives inside your repository with zero runtime lock-in or per-seat fees.",
  },
];

// Localized FAQ copy for EN/ZH landing pages.
// 中英文常见问题文案与条目。
export function getLocalizedFaqCopy(locale: MarketingLocale) {
  if (locale === "zh") {
    return {
      eyebrow: "常见问题",
      title: "开始前你想了解的细节",
      subtitle: "涵盖技术栈、数据库、多通道支付与多端协同的核心说明。",
      entries: [
        {
          question: "openstarter 使用了哪些核心技术栈？",
          answer:
            "Web 端采用 TanStack Start 与 React，后端使用 Hono RPC（挂载于 /api/*），数据库基于 Drizzle ORM + Cloudflare D1，认证由 Better-Auth 驱动，UI 基于 Tailwind CSS 4 与 shadcn/ui。",
        },
        {
          question: "内置支持哪些支付通道？",
          answer:
            "开箱支持 Stripe、PayPal、支付宝、微信支付以及面向移动端内购的 RevenueCat Webhook，并通过 PaymentManager 统一封装。",
        },
        {
          question: "本地开发需要额外配置外部数据库吗？",
          answer:
            "不需要。本地开发通过 @cloudflare/vite-plugin 在 workerd 中运行并自动连接本地 D1 实例，执行一次 pnpm db:migrate 即可启动。",
        },
        {
          question: "Desktop、Mobile 等其他端如何与后端联动？",
          answer:
            "仓库内的桌面端（Electron）、移动端（Expo）、浏览器扩展（WXT）、CLI 与小程序（Taro）均已预置认证与请求客户端，统一接入 apps/web 提供的 /api/* 接口。",
        },
        {
          question: "如何调整付费套餐、新用户赠分与返佣比例？",
          answer:
            "商品目录在 apps/web/src/api/modules/billing/products.ts 维护；注册赠送积分与推广返佣比例（基点制）直接通过环境变量控制。",
        },
        {
          question: "可以用于商业项目吗？是否有运行时锁定？",
          answer:
            "完全可以。所有业务逻辑全部内聚在你的代码仓库中，无外部 SaaS 运行时依赖，也没有按席位收费。",
        },
      ] satisfies FaqEntry[],
    };
  }

  return {
    eyebrow: "FAQ",
    title: "Frequently asked questions",
    subtitle:
      "Everything you need to know about the stack, database, payments, and monorepo setup.",
    entries: FAQ_ENTRIES,
  };
}
