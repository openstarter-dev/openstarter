// English marketing copy bundle.
// 营销落地页英文文案配置。

import { Blocks, CreditCard, Globe, ShieldCheck, Terminal, Zap } from "@/lib/icons";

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

export const EN_MARKETING_BUNDLE: MarketingLocaleBundle = {
  header: {
    closeMenu: "Close menu",
    dashboard: "Dashboard",
    menuTitle: "Menu",
    navLinks: [
      { hash: "stack", label: "Stack", to: "/" },
      { hash: "features", label: "Features", to: "/" },
      { label: "Pricing", to: "/pricing" },
      { label: "Blog", to: "/blog" },
      { hash: "faq", label: "FAQ", to: "/" },
    ],
    openMenu: "Open menu",
    signIn: "Sign in",
    signUp: "Get started",
  },
  hero: {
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
      { name: "Auth Rate Limiter", status: "Built-in", detail: "D1-backed Better-Auth rules" },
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
  },
  stack: {
    eyebrow: "Architecture & DX",
    title: "From clone to global edge in three commands",
    subtitle: "Develop and deploy on the exact same Cloudflare workerd runtime with zero drift.",
    badges: STACK_BADGES,
    steps: [
      {
        step: "01",
        title: "Initialize environment",
        command: "pnpm env:init",
        description:
          "Copies env templates and generates a strong BETTER_AUTH_SECRET automatically.",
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
  },
  features: {
    eyebrow: "Core Capabilities",
    title: "Everything you need for production SaaS",
    subtitle:
      "Clean domain modules with Zod schemas, Hono routers, and isolated services ready to customize.",
    items: [
      {
        icon: Zap,
        tag: "Type Safety",
        title: "End-to-end TypeScript",
        description:
          "Drizzle ORM, Zod boundary validation, and Hono RPC keep server contracts and UI clients in sync.",
      },
      {
        icon: ShieldCheck,
        tag: "Auth & RBAC",
        title: "Auth & permissions out of the box",
        description:
          "Better-Auth wired with OAuth, Passkeys, 2FA, organizations, invite codes, and shared RBAC roles.",
      },
      {
        icon: CreditCard,
        tag: "Monetization",
        title: "Payments, credits & referrals",
        description:
          "Stripe, PayPal, Alipay, WeChat Pay, and RevenueCat paired with FIFO credits and BPS referral payouts.",
      },
      {
        icon: Globe,
        tag: "Edge Native",
        title: "Cloudflare D1 & object storage",
        description:
          "Atomic D1 batch writes, built-in auth rate limiting, and S3 / R2 object storage support.",
      },
      {
        icon: Blocks,
        tag: "Multi-Platform",
        title: "Six clients, one Hono backend",
        description:
          "Web, Electron desktop, Expo mobile, WXT extension, CLI, and Mini-App all consume the same /api/* API.",
      },
      {
        icon: Terminal,
        tag: "Growth & AI",
        title: "CMS blog, SEO & MCP server",
        description:
          "Built-in posts & taxonomy admin, dynamic sitemap/llms.txt, EN/ZH i18n, and /api/mcp endpoint.",
      },
    ],
  },
  cta: {
    eyebrow: "Ready to Launch",
    title: "Spend time on what makes your product unique",
    subtitle:
      "Stop rebuilding auth flows, payment webhooks, RBAC, and credit ledgers. Clone openstarter and ship today.",
    primaryGuest: "Create free account",
    primaryAuthed: "Open dashboard",
    secondary: "Read the blog",
  },
  footer: {
    tagline:
      "Production-ready full-stack SaaS starter built on TanStack Start, Hono RPC, and Cloudflare D1.",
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
  },
};
