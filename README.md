<div align="center">

# openstarter

**Ship your SaaS in days, not months.**

An opinionated, production-ready full-stack SaaS starter. Clone it, rebrand it,
and start building your product instead of your boilerplate — auth, billing,
i18n, SEO, and six client platforms are already wired up and working together.

</div>

## Features

- **Marketing site** — Polished hero, features, pricing, FAQ, blog (SSR), and
  docs-ready layout, all rebrandable from a single `branding.ts` file.
- **Full auth experience** — Email/password, OAuth (Google/GitHub/Apple), magic
  link, email OTP, passkey, two-factor, anonymous sign-in, password reset,
  organizations & teams, invite codes, powered by Better-Auth.
- **Billing out of the box** — Stripe / PayPal / Alipay / WeChat Pay,
  subscription lifecycle, credit system (FIFO consumption, revocation, history),
  order management, webhook orchestration, customer portal, plan gating.
- **Typed full-stack API** — Hono RPC mounted at `/api/*` with end-to-end type
  safety from server to every client.
- **Six platforms, one codebase** — Web, Desktop (Electron), Mobile (Expo),
  Browser Extension (WXT), CLI, and WeChat Mini-App (Taro) sharing one API,
  auth session, and design system.
- **Transactional email** — Resend + Cloudflare with 7 bilingual React Email
  templates and graceful channel degradation.
- **Internationalization** — inlang/Paraglide, request-scoped locale, works on
  web and mobile.
- **RBAC & API Keys** — Role-based access control with wildcard permission
  matching, plus service-to-service API key authentication.
- **SEO ready** — sitemap.xml, robots.txt, llms.txt, Open Graph, Twitter Card,
  canonical URLs.
- **Admin console** — Built-in admin routes for managing users and the product.

## Why openstarter

Most starters give you a login page and a TODO list. openstarter gives you the
boring 80% that every SaaS needs but nobody wants to build:

- **Production-ready, not demo-ready** — Billing webhooks, credit revocation,
  permission matching, email fallbacks, no-FOUC theming. The edge cases are
  already handled.
- **Truly full-stack, truly typed** — One worker serves both the app and the API
  (Cloudflare Workers via the official `@cloudflare/vite-plugin`); Hono RPC gives
  you autocomplete from database schema to UI.
- **Multi-platform by default** — Your indie SaaS probably needs a CLI, a
  browser extension, or a mini-app eventually. They're already in the monorepo,
  sharing auth and API.
- **Batteries included, swappable** — Cloudflare D1 by default (sqlite locally,
  no external database needed), pluggable email providers.
- **Indie-hacker friendly** — One `.env` (`apps/web/.env`) for the shared API URL,
  one command to run everything, one command to deploy to Cloudflare Workers.

## Tech Stack

| Layer     | Technology                                                                  |
| --------- | --------------------------------------------------------------------------- |
| Framework | TanStack Start + TanStack Router (file-based, SSR)                          |
| Hosting   | Cloudflare Workers (official `@cloudflare/vite-plugin`, workerd everywhere) |
| Backend   | Hono (mounted at `/api/*`, RPC client)                                      |
| Auth      | Better-Auth (sessions, OAuth, 2FA, passkey, orgs)                           |
| Database  | Drizzle ORM — Cloudflare D1 (real D1 in local dev too, via workerd)         |
| UI        | shadcn + Base UI primitives, Tailwind CSS v4, next-themes                   |
| Monorepo  | Turborepo + pnpm workspaces                                                 |
| Desktop   | Electron (electron-builder + auto-update)                                   |
| Mobile    | Expo (React Native)                                                         |
| Extension | WXT + React                                                                 |
| Mini-App  | Taro (WeChat)                                                               |
| Email     | Resend + Cloudflare, React Email                                            |
| Payments  | Stripe, PayPal, Alipay, WeChat Pay                                          |
| i18n      | inlang / Paraglide (web, extension)、i18next + react-i18next (mobile)       |
| Testing   | Vitest                                                                      |
| Linting   | oxlint + oxfmt                                                              |

## Project Structure

```
openstarter/
├── apps/                  # each app owns everything it needs — no shared packages
│   ├── web/               # full-stack app (TanStack Start SSR + Hono backend at /api/*)
│   │   └── src/
│   │       ├── api/                 # backend: Hono RPC, Drizzle db layer (D1), better-auth,
│   │       │                        # billing, email, MCP — the whole server
│   │       ├── shared/              # resp / logger / id / hash / contracts + rbac helpers
│   │       ├── i18n/                # Paraglide runtime (messages/ at the app root)
│   │       ├── components/ui/       # shadcn ui kit
│   │       ├── routes/_marketing/   # public marketing pages
│   │       ├── routes/_auth-pages/  # login (centered, no chrome)
│   │       ├── routes/_app/         # authenticated app (sidebar shell)
│   │       ├── routes/admin/        # admin console
│   │       ├── routes/blog/         # blog (SSR via RPC)
│   │       └── lib/                 # branding, SEO, auth client, rpc bridge
│   ├── desktop/           # Electron shell (loads web remotely)
│   ├── mobile/            # Expo React Native app
│   ├── extension/         # Chrome browser extension (WXT + React)
│   ├── cli/               # CLI tool (device auth login + CRUD)
│   └── mini-app/          # WeChat mini-app (Taro)
└── scripts/               # env setup, desktop runner, shared vitest config
```

There is no `packages/` directory: the former `@openstarter/*` shared libraries
were inlined into the apps that consume them — each app is self-contained.

## Quick Start

```bash
pnpm install
pnpm env:init        # copies .env, .dev.vars & wrangler.jsonc templates and generates BETTER_AUTH_SECRET
pnpm doctor          # verifies Node version, local configs, and D1 status
pnpm db:migrate      # applies Drizzle SQLite migrations to local D1
pnpm db:seed         # (optional) seeds an admin user and sample blog posts
pnpm dev:web         # starts TanStack Start + Hono API in local workerd
```

`apps/web/.env` is the single environment source for the whole monorepo.
Every entry point reads it directly — Vite for build-time `VITE_*`, and each
app's own build entry for the rest — so no global env wrapper is needed. Every
app derives its API base URL from `VITE_APP_URL` (falling back to
`http://localhost:3000`, so local dev needs no value). Better-auth's
`baseURL`, SSR canonical URLs and email links read that same variable directly
from `process.env` — there are no aliases.

Two templates are kept in sync key-by-key: `apps/web/.env.example` (local dev)
and `apps/web/.env.production.example` (production). On Cloudflare Workers the
production file is a checklist — copy the plain values into `wrangler.jsonc`
`vars` and the secrets via `wrangler secret put`. `apps/web` deploys as a
Cloudflare Worker via the official `@cloudflare/vite-plugin` (dev runs workerd
with bindings from `wrangler.jsonc`), so runtime server vars in dev come from
`apps/web/.dev.vars` (copy `.dev.vars.example`) instead of `.env`.

Open [http://localhost:3000](http://localhost:3000). The API is served from the
same origin under `/api/*`. Product branding starts in
apps/web/src/lib/branding.ts; each app README documents its platform-specific
commands.

## Deploy to Cloudflare Workers

`apps/web` is a TanStack Start app built through the official
`@cloudflare/vite-plugin` (dev and build both run in workerd; bindings are read
from `wrangler.jsonc`). `wrangler.jsonc` is git-ignored because it carries
production bindings, so start from the committed template:

```bash
cd apps/web
cp wrangler.example.jsonc wrangler.jsonc
```

Fill in the placeholders:

| Placeholder                  | Value                                                       |
| ---------------------------- | ----------------------------------------------------------- |
| `routes[].pattern`           | production hostname (apex or www — pick one, 301 the other) |
| `compatibility_date`         | any date your wrangler version supports                     |
| `vars.VITE_APP_URL`          | the production app URL (single origin)                      |
| `d1_databases[].database_id` | output of `wrangler d1 create openstarter-db`               |

Then deploy and finish the one-time setup:

```bash
pnpm --filter web run deploy   # vite build + wrangler deploy
cd apps/web && wrangler secret put BETTER_AUTH_SECRET
pnpm -F web db:migrate:prod    # applies migrations to remote D1 via drizzle.config.ts
```

- The custom-domain zone must be active in the same Cloudflare account. Wrangler
  creates the proxied DNS record and certificate itself — don't pre-create one.
- `vite build` emits `dist/` plus a generated output `wrangler.json`; wrangler
  loads it through `.wrangler/deploy/config.json`. Both are generated — don't edit.
- `wrangler d1 migrations apply` without `--remote` only touches local D1.
- Only the template is committed. For CI, generate `wrangler.jsonc` from
  environment variables instead of committing the working copy.

## Contact

- **GitHub**: [openstarter-dev/openstarter](https://github.com/openstarter-dev/openstarter) — issues and PRs welcome
- **X (Twitter)**: [@kirin092600](https://x.com/kirin092600)
- **微信**: shilipai0926
- **微信群**: shilipai0926

If openstarter helps you ship faster, consider giving it a ⭐️
