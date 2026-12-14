// Bilingual structured copy and configuration for marketing landing pages.
// 营销落地页双语结构化文案与配置中心（基于 @/i18n/runtime 即时切换 EN/中文）。

import { getLocale } from "@/i18n/runtime";
import type { LucideIcon } from "@/lib/icons";
import {
  Blocks,
  CreditCard,
  FileCode2,
  Globe,
  Layers,
  ShieldCheck,
  Terminal,
  Zap,
} from "@/lib/icons";

export type MarketingLocale = "en" | "zh";

export type MarketingNavLink = {
  hash?: string;
  label: string;
  to: "/" | "/pricing" | "/blog";
};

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

/**
 * Resolve current marketing locale from Paraglide runtime (`zh` or `en`).
 * 从 Paraglide 运行时读取当前语言环境，仅回落到受支持的双语标识。
 */
export function resolveMarketingLocale(): MarketingLocale {
  return getLocale() === "zh" ? "zh" : "en";
}

export function getHeaderCopy(locale: MarketingLocale) {
  if (locale === "zh") {
    return {
      closeMenu: "关闭菜单",
      dashboard: "进入控制台",
      menuTitle: "导航菜单",
      navLinks: [
        { hash: "stack", label: "技术栈", to: "/" },
        { hash: "features", label: "核心能力", to: "/" },
        { label: "定价", to: "/pricing" },
        { label: "博客", to: "/blog" },
        { hash: "faq", label: "常见问题", to: "/" },
      ] satisfies readonly MarketingNavLink[],
      openMenu: "打开菜单",
      signIn: "登录",
      signUp: "免费注册",
    };
  }

  return {
    closeMenu: "Close menu",
    dashboard: "Dashboard",
    menuTitle: "Menu",
    navLinks: [
      { hash: "stack", label: "Stack", to: "/" },
      { hash: "features", label: "Features", to: "/" },
      { label: "Pricing", to: "/pricing" },
      { label: "Blog", to: "/blog" },
      { hash: "faq", label: "FAQ", to: "/" },
    ] satisfies readonly MarketingNavLink[],
    openMenu: "Open menu",
    signIn: "Sign in",
    signUp: "Get started",
  };
}

export function getHeroCopy(locale: MarketingLocale): HeroCopy {
  if (locale === "zh") {
    return {
      badge: "TanStack Start · Hono RPC · Cloudflare D1",
      titlePrefix: "数天内交付你的 ",
      titleHighlight: "全栈 SaaS",
      titleSuffix: "，而非数月。",
      subtitle:
        "认证、RBAC 权限、多通道支付、FIFO 积分返佣、CMS 博客、双语国际化与 MCP 服务已全链路打通，一套代码覆盖 Web 与六端应用。",
      primaryCtaGuest: "立即免费开始",
      primaryCtaAuthed: "前往控制台",
      secondaryCta: "查看定价方案",
      highlights: [
        "零外部数据库依赖，Cloudflare D1 开箱运行",
        "端到端 Hono RPC 类型推导，无需代码生成",
        "支持 Stripe / PayPal / 支付宝 / 微信支付",
      ],
      previewCommand: "pnpm env:init && pnpm db:migrate && pnpm dev:web",
      previewCopiedToast: "启动命令已复制到剪贴板",
      previewTabs: [
        { id: "rpc", label: "类型安全 RPC", path: "apps/web/src/modules/user/api.ts" },
        { id: "auth", label: "认证与计费", path: "apps/web/src/api/modules/billing" },
        { id: "platforms", label: "六端 Monorepo", path: "apps/* -> /api/*" },
      ],
      rpcSnippetTitle: "end-to-end-rpc.ts",
      rpcSnippetLines: [
        'import { hcWithType } from "@/api/client";',
        "",
        'const api = hcWithType("/");',
        "const { data } = await api.api.user.orders.$get({",
        '  query: { page: "1", pageSize: "10" },',
        "});",
        "// data 与全局错误响应由 Hono 路由自动推导类型",
      ],
      rpcMetrics: [
        { label: "边缘冷启动", value: "< 15 ms", hint: "Cloudflare workerd 原生执行" },
        { label: "认证方式", value: "6+ 种", hint: "密码 / OAuth / Passkey / 2FA / OTP" },
        { label: "积分账本", value: "FIFO", hint: "支持过期、批量扣减与返佣结算" },
        { label: "客户端覆盖", value: "6 端", hint: "共享同一 /api/* 后端契约" },
      ],
      authModules: [
        { name: "Better-Auth 引擎", status: "已就绪", detail: "OAuth · Passkey · 2FA · 邀请码" },
        { name: "RBAC 权限控制", status: "已就绪", detail: "角色矩阵与 API 路由级中间件" },
        { name: "多通道支付", status: "已就绪", detail: "Stripe · PayPal · 支付宝 · 微信" },
        { name: "边缘速率限制", status: "零 D1 写入", detail: "Workers RateLimit 边缘计数" },
        { name: "FIFO 积分系统", status: "原子批处理", detail: "注册赠分 · 过期核销 · 流水" },
        { name: "推广返佣引擎", status: "基点精确", detail: "归因追踪 · 后台核销与作废" },
      ],
      platformItems: [
        { name: "Web 应用", stack: "TanStack Start + SSR", endpoint: "/api/* (进程内桥接)" },
        { name: "桌面端 Desktop", stack: "Electron + React", endpoint: "HTTPS + API Proxy" },
        { name: "移动端 Mobile", stack: "Expo Router + Native", endpoint: "RevenueCat + Bearer" },
        { name: "浏览器扩展", stack: "WXT + React", endpoint: "Bearer 会话桥接" },
        { name: "命令行 CLI", stack: "Node CLI + 设备码授权", endpoint: "Device Auth Flow" },
        { name: "微信小程序", stack: "Taro + React", endpoint: "统一 JSON 信封协议" },
      ],
    };
  }

  return {
    badge: "TanStack Start · Hono RPC · Cloudflare D1",
    titlePrefix: "Ship your ",
    titleHighlight: "full-stack SaaS",
    titleSuffix: " in days, not months.",
    subtitle:
      "Auth, RBAC, multi-provider payments, FIFO credits, referrals, CMS blog, Paraglide i18n, and an MCP server — all pre-wired in a Cloudflare-native monorepo.",
    primaryCtaGuest: "Start building free",
    primaryCtaAuthed: "Go to dashboard",
    secondaryCta: "View pricing",
    highlights: [
      "Zero external DB setup with Cloudflare D1",
      "End-to-end Hono RPC types without codegen",
      "Stripe, PayPal, Alipay & WeChat Pay ready",
    ],
    previewCommand: "pnpm env:init && pnpm db:migrate && pnpm dev:web",
    previewCopiedToast: "Startup command copied to clipboard",
    previewTabs: [
      { id: "rpc", label: "Type-Safe RPC", path: "apps/web/src/modules/user/api.ts" },
      { id: "auth", label: "Auth & Billing", path: "apps/web/src/api/modules/billing" },
      { id: "platforms", label: "6-App Monorepo", path: "apps/* -> /api/*" },
    ],
    rpcSnippetTitle: "end-to-end-rpc.ts",
    rpcSnippetLines: [
      'import { hcWithType } from "@/api/client";',
      "",
      'const api = hcWithType("/");',
      "const { data } = await api.api.user.orders.$get({",
      '  query: { page: "1", pageSize: "10" },',
      "});",
      "// Full request, query & error envelope inference",
    ],
    rpcMetrics: [
      { label: "Edge Runtime", value: "< 15 ms", hint: "Native workerd SSR + API" },
      { label: "Auth Methods", value: "6+ Flows", hint: "Password · OAuth · Passkey · 2FA" },
      { label: "Credit Ledger", value: "FIFO", hint: "Expiration, batching & referral" },
      { label: "Client Targets", value: "6 Apps", hint: "Unified /api/* Hono backend" },
    ],
    authModules: [
      { name: "Better-Auth Engine", status: "Active", detail: "OAuth · Passkey · 2FA · Invites" },
      { name: "RBAC Middleware", status: "Active", detail: "Shared roles & admin controls" },
      { name: "Payment Manager", status: "Active", detail: "Stripe · PayPal · Alipay · WeChat" },
      { name: "Edge Rate Limiter", status: "0 D1 Writes", detail: "Workers ratelimits bindings" },
      { name: "FIFO Credit Pool", status: "Atomic", detail: "Welcome gifts · Expiry · History" },
      { name: "Referral Ledger", status: "BPS Precision", detail: "Attribution · Settle · Void" },
    ],
    platformItems: [
      { name: "Web App", stack: "TanStack Start + SSR", endpoint: "/api/* (In-process bridge)" },
      { name: "Desktop App", stack: "Electron + React", endpoint: "HTTPS + API Proxy" },
      { name: "Mobile App", stack: "Expo Router + RN", endpoint: "RevenueCat + Bearer" },
      { name: "Extension", stack: "WXT + React", endpoint: "Bearer Session Bridge" },
      { name: "CLI Tool", stack: "Node CLI + Device Code", endpoint: "OAuth Device Flow" },
      { name: "Mini-App", stack: "Taro + React", endpoint: "Shared JSON Envelope" },
    ],
  };
}

export function getStackCopy(locale: MarketingLocale): StackCopy {
  const badges = [
    "TanStack Start",
    "Hono RPC",
    "Cloudflare D1",
    "Drizzle ORM",
    "Better-Auth",
    "Tailwind CSS 4",
    "Paraglide i18n",
    "MCP Server",
  ] as const;

  if (locale === "zh") {
    return {
      eyebrow: "架构与开发体验",
      title: "从克隆仓库到线上部署，只需三步",
      subtitle: "开发与生产统一运行在 Cloudflare workerd，告别环境不一致。",
      badges,
      steps: [
        {
          step: "01",
          title: "初始化环境变量",
          command: "pnpm env:init",
          description: "自动复制并生成高强度 BETTER_AUTH_SECRET，未配置的通道保持安全关闭。",
        },
        {
          step: "02",
          title: "迁移本地 D1 库",
          command: "pnpm db:migrate",
          description: "基于 Drizzle SQLite 迁移文件一键建表，零外部数据库运维负担。",
        },
        {
          step: "03",
          title: "本地联调或一键发布",
          command: "pnpm deploy",
          description: "同时支持 pnpm dev:web 本地 workerd 热更新与 Cloudflare Workers 全球边缘部署。",
        },
      ],
    };
  }

  return {
    eyebrow: "Architecture & DX",
    title: "From clone to global edge in three commands",
    subtitle: "Develop and deploy on the exact same Cloudflare workerd runtime with zero drift.",
    badges,
    steps: [
      {
        step: "01",
        title: "Initialize environment",
        command: "pnpm env:init",
        description: "Copies env templates and generates a strong BETTER_AUTH_SECRET automatically.",
      },
      {
        step: "02",
        title: "Migrate local D1",
        command: "pnpm db:migrate",
        description: "Applies Drizzle SQLite migrations locally with zero external database setup.",
      },
      {
        step: "03",
        title: "Run or ship globally",
        command: "pnpm deploy",
        description: "Hot-reload in local workerd with pnpm dev:web or deploy directly to Workers.",
      },
    ],
  };
}

export function getFeaturesCopy(locale: MarketingLocale): FeaturesCopy {
  if (locale === "zh") {
    return {
      eyebrow: "全栈核心能力",
      title: "生产级 SaaS 所需的每一块拼图",
      subtitle: "模块化领域架构（Schema、Router、Service 清晰分层），直接投入真实业务开发。",
      items: [
        {
          icon: Zap,
          tag: "Type Safety",
          title: "端到端强类型链路",
          description: "Drizzle ORM、Zod 边界校验与 Hono RPC 全程无缝推导，服务端改动即时反映到前端调用。",
        },
        {
          icon: ShieldCheck,
          tag: "Auth & RBAC",
          title: "完整认证与权限体系",
          description: "内置 Better-Auth，支持邮箱密码、OAuth、Passkey、2FA、组织管理、邀请码与细粒度 RBAC。",
        },
        {
          icon: CreditCard,
          tag: "Monetization",
          title: "多通道支付与积分返佣",
          description: "集成 Stripe、PayPal、支付宝、微信支付及 RevenueCat，配套 FIFO 积分账本与推广返佣结算。",
        },
        {
          icon: Globe,
          tag: "Edge Native",
          title: "Cloudflare D1 与边缘限流",
          description: "基于 Workers D1 批处理原子写入、Workers 边缘速率限制（零 D1 写入），以及 R2/S3 文件上传。",
        },
        {
          icon: Blocks,
          tag: "Multi-Platform",
          title: "六端客户端共享后端",
          description: "Web、Electron 桌面端、Expo 移动端、WXT 扩展、CLI 与微信小程序共享同一套 /api/* 接口。",
        },
        {
          icon: FileCode2,
          tag: "Growth & AI",
          title: "博客 CMS、SEO 与 MCP 服务",
          description: "自带文章与分类管理后台、动态 sitemap/llms.txt、中英双语路由及标准 /api/mcp 接口。",
        },
      ],
    };
  }

  return {
    eyebrow: "Core Capabilities",
    title: "Everything you need for production SaaS",
    subtitle: "Clean domain modules with Zod schemas, Hono routers, and isolated services ready to customize.",
    items: [
      {
        icon: Zap,
        tag: "Type Safety",
        title: "End-to-end TypeScript",
        description: "Drizzle ORM, Zod boundary validation, and Hono RPC keep server contracts and UI clients in sync.",
      },
      {
        icon: ShieldCheck,
        tag: "Auth & RBAC",
        title: "Auth & permissions out of the box",
        description: "Better-Auth wired with OAuth, Passkeys, 2FA, organizations, invite codes, and shared RBAC roles.",
      },
      {
        icon: CreditCard,
        tag: "Monetization",
        title: "Payments, credits & referrals",
        description: "Stripe, PayPal, Alipay, WeChat Pay, and RevenueCat paired with FIFO credits and BPS referral payouts.",
      },
      {
        icon: Globe,
        tag: "Edge Native",
        title: "Cloudflare D1 & edge rate limits",
        description: "Atomic D1 batch writes, zero-write Workers auth rate limiting, and S3 / R2 object storage support.",
      },
      {
        icon: Blocks,
        tag: "Multi-Platform",
        title: "Six clients, one Hono backend",
        description: "Web, Electron desktop, Expo mobile, WXT extension, CLI, and Mini-App all consume the same /api/* API.",
      },
      {
        icon: Terminal,
        tag: "Growth & AI",
        title: "CMS blog, SEO & MCP server",
        description: "Built-in posts & taxonomy admin, dynamic sitemap/llms.txt, EN/ZH i18n, and /api/mcp endpoint.",
      },
    ],
  };
}

export function getCtaCopy(locale: MarketingLocale): CtaCopy {
  if (locale === "zh") {
    return {
      eyebrow: "立即启程",
      title: "把时间留给真正有差异化的产品功能",
      subtitle: "别再重复编写登录注册、支付回调、权限校验与积分流水。克隆 openstarter，今天就上线你的第一个版本。",
      primaryGuest: "免费创建账号",
      primaryAuthed: "进入控制台",
      secondary: "阅读工程博客",
    };
  }

  return {
    eyebrow: "Ready to Launch",
    title: "Spend time on what makes your product unique",
    subtitle: "Stop rebuilding auth flows, payment webhooks, RBAC, and credit ledgers. Clone openstarter and ship today.",
    primaryGuest: "Create free account",
    primaryAuthed: "Open dashboard",
    secondary: "Read the blog",
  };
}

export function getFooterCopy(locale: MarketingLocale): FooterCopy {
  if (locale === "zh") {
    return {
      tagline: "基于 TanStack Start、Hono RPC 与 Cloudflare D1 构建的全栈 SaaS 启动模板。",
      productTitle: "产品导航",
      resourcesTitle: "文档与合规",
      connectTitle: "社区联系",
      productLinks: [
        { hash: "stack", label: "技术栈", to: "/" },
        { hash: "features", label: "核心能力", to: "/" },
        { label: "定价方案", to: "/pricing" },
        { hash: "faq", label: "常见问题", to: "/" },
      ],
      resourceLinks: [
        { label: "工程博客", to: "/blog" },
        { label: "隐私政策", to: "/privacy" },
        { label: "服务条款", to: "/terms" },
      ],
      rights: "保留所有权利",
    };
  }

  return {
    tagline: "Production-ready full-stack SaaS starter built on TanStack Start, Hono RPC, and Cloudflare D1.",
    productTitle: "Product",
    resourcesTitle: "Resources & Legal",
    connectTitle: "Connect",
    productLinks: [
      { hash: "stack", label: "Stack", to: "/" },
      { hash: "features", label: "Features", to: "/" },
      { label: "Pricing", to: "/pricing" },
      { hash: "faq", label: "FAQ", to: "/" },
    ],
    resourceLinks: [
      { label: "Blog", to: "/blog" },
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms of Service", to: "/terms" },
    ],
    rights: "All rights reserved.",
  };
}

export { Layers };
