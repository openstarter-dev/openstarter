// Chinese marketing copy bundle.
// 营销落地页中文文案配置。

import { Blocks, CreditCard, FileCode2, Globe, ShieldCheck, Zap } from "@/lib/icons";

import type { MarketingLocaleBundle } from "./types";

const STACK_BADGES = [
  "TanStack Start",
  "Hono RPC",
  "Cloudflare D1",
  "Drizzle ORM",
  "Better-Auth",
  "Tailwind CSS 4",
  "Paraglide i18n",
  "MCP Server",
] as const;

export const ZH_MARKETING_BUNDLE: MarketingLocaleBundle = {
  header: {
    closeMenu: "关闭菜单",
    dashboard: "进入控制台",
    menuTitle: "导航菜单",
    navLinks: [
      { hash: "stack", label: "技术栈", to: "/" },
      { hash: "features", label: "核心能力", to: "/" },
      { label: "定价", to: "/pricing" },
      { label: "博客", to: "/blog" },
      { hash: "faq", label: "常见问题", to: "/" },
    ],
    openMenu: "打开菜单",
    signIn: "登录",
    signUp: "免费注册",
  },
  hero: {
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
      { name: "认证限流保护", status: "内置就绪", detail: "Better-Auth D1 分级限流规则" },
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
  },
  stack: {
    eyebrow: "架构与开发体验",
    title: "从克隆仓库到线上部署，只需三步",
    subtitle: "开发与生产统一运行在 Cloudflare workerd，告别环境不一致。",
    badges: STACK_BADGES,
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
        description:
          "同时支持 pnpm dev:web 本地 workerd 热更新与 Cloudflare Workers 全球边缘部署。",
      },
    ],
  },
  features: {
    eyebrow: "全栈核心能力",
    title: "生产级 SaaS 所需的每一块拼图",
    subtitle: "模块化领域架构（Schema、Router、Service 清晰分层），直接投入真实业务开发。",
    items: [
      {
        icon: Zap,
        tag: "Type Safety",
        title: "端到端强类型链路",
        description:
          "Drizzle ORM、Zod 边界校验与 Hono RPC 全程无缝推导，服务端改动即时反映到前端调用。",
      },
      {
        icon: ShieldCheck,
        tag: "Auth & RBAC",
        title: "完整认证与权限体系",
        description:
          "内置 Better-Auth，支持邮箱密码、OAuth、Passkey、2FA、组织管理、邀请码与细粒度 RBAC。",
      },
      {
        icon: CreditCard,
        tag: "Monetization",
        title: "多通道支付与积分返佣",
        description:
          "集成 Stripe、PayPal、支付宝、微信支付及 RevenueCat，配套 FIFO 积分账本与推广返佣结算。",
      },
      {
        icon: Globe,
        tag: "Edge Native",
        title: "Cloudflare D1 与对象存储",
        description: "基于 Workers D1 批处理原子写入、内置认证限流规则，以及 R2/S3 文件上传能力。",
      },
      {
        icon: Blocks,
        tag: "Multi-Platform",
        title: "六端客户端共享后端",
        description:
          "Web、Electron 桌面端、Expo 移动端、WXT 扩展、CLI 与微信小程序共享同一套 /api/* 接口。",
      },
      {
        icon: FileCode2,
        tag: "Growth & AI",
        title: "博客 CMS、SEO 与 MCP 服务",
        description:
          "自带文章与分类管理后台、动态 sitemap/llms.txt、中英双语路由及标准 /api/mcp 接口。",
      },
    ],
  },
  cta: {
    eyebrow: "立即启程",
    title: "把时间留给真正有差异化的产品功能",
    subtitle:
      "别再重复编写登录注册、支付回调、权限校验与积分流水。克隆 openstarter，今天就上线你的第一个版本。",
    primaryGuest: "免费创建账号",
    primaryAuthed: "进入控制台",
    secondary: "阅读工程博客",
  },
  footer: {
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
  },
};
