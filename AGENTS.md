# AGENTS.md

This file provides guidance to AI coding agents when working with code in this repository.

## Project Overview

openstarter is a production-ready full-stack SaaS starter built with:

- **Monorepo**: Turborepo + pnpm workspaces
- **Framework**: TanStack Start + TanStack Router (web)
- **Backend**: Hono RPC API mounted at `/api/*`
- **Database**: Drizzle ORM (Cloudflare D1; sqlite dialect for D1 and the test harness)
- **Multi-platform**: Web, Desktop (Electron), Mobile (Expo), Browser Extension (WXT), CLI, Mini-App (Taro)
- **Auth**: Better-Auth with OAuth, passkey, 2FA, organizations
- **Billing**: Stripe/PayPal/Alipay/WeChat Pay with credit system
- **i18n**: inlang/Paraglide (web)、@wxt-dev/i18n (extension)、i18next + react-i18next (mobile)
- **Testing**: Vitest
- **Linting**: oxlint + oxfmt (Oxc toolchain)

## Monorepo Structure

```
openstarter/
├── apps/                  # Client applications — each app owns everything it needs
│   ├── web/               # TanStack Start (SSR, file-based routing) — hosts the full
│   │                      # backend in src/api (Hono RPC, Drizzle db layer, better-auth,
│   │                      # billing, email; mounted at /api/*), the shared helpers in
│   │                      # src/shared, i18n in src/i18n (+ project.inlang + messages/
│   │                      # at the app root, Paraglide compiled to src/i18n/compiled),
│   │                      # the shadcn ui kit in src/components/ui, and the client-side
│   │                      # feature modules in src/modules (see Client Feature Modules)
│   ├── desktop/           # Electron + React (minimal ui subset in renderer components/ui)
│   ├── mobile/            # Expo Router (React Native) — src/i18n (i18next), nativewind
│   │                      # reusables in src/components/ui
│   ├── extension/         # WXT + React (src/i18n + locales/, minimal ui subset)
│   ├── cli/               # Command-line interface
│   └── mini-app/          # Taro (WeChat Mini App)
│
└── scripts/               # env setup, desktop runner, shared vitest config
```

There is no `packages/` directory: the former `@openstarter/*` shared libraries
(shared / auth clients / per-platform i18n / ui kits) were inlined into the
apps that consumed them. Cross-app code reuse is intentionally not shared
through a workspace package anymore.

## API Architecture (`apps/web/src/api/`)

The API is organized as modular domains under `src/modules/`, with each domain following a consistent structure:

```
src/
├── index.ts               # Hono app entry, route composition root
├── db/                    # Database layer: Drizzle schema (schema.ts),
│                          # D1 migrations (db/migrations/sqlite), runtime client
│                          # (db/server.ts), test factory (db/testing/)
├── email/                 # Transactional email: React Email templates + Resend/
│                          # Cloudflare Mailchannels providers (sendEmail)
├── middleware/            # Auth, RBAC, plan gating middleware
├── schema/                # All Zod validation schemas + domain value vocabularies
│                          # (mirrors modules/: schema/user.ts, schema/admin/overview.ts, schema/mcp.ts, ...)
└── modules/               # Domain modules (routers + services colocated)
    ├── auth/              # Better-Auth engine (server.ts, env, email callbacks, hooks,
    │                      # invite codes, rbac service, types) mounted at /api/auth/*
    ├── billing/           # Checkout + payment providers/webhooks, credits (FIFO),
    │                      # subscriptions, referral commissioning (billing/referral —
    │                      # distinct from user-facing modules/referral); the mobile
    │                      # client billing (RevenueCat/Superwall) lives in apps/mobile/src/billing
    ├── storage/           # Image upload (S3/R2)
    ├── mcp/               # MCP server mounted at /api/mcp (read-only + ticket writes)
    ├── status/            # Health/status endpoint
    ├── user/              # Profile, subscriptions, credits, orders
    ├── admin/             # Admin-only routes
    │   ├── analytics/     # Admin metrics
    │   ├── overview/      # User/order/subscription/credit lists, invite codes
    │   ├── referral/      # Commission config/settle/void, relations
    │   └── tickets/       # Support ticket management
    ├── support/           # User-facing support
    │   ├── tickets/       # Create/reply to support tickets
    │   └── apikeys/       # API key management
    ├── content/           # Blog, posts, taxonomy, SEO
    │   ├── posts/         # Article CRUD
    │   ├── blog/          # Published articles list
    │   ├── taxonomy/      # Categories/tags
    │   └── seo/           # SEO data (sitemap, llms.txt)
    ├── referral/          # User-facing referral (code, relations, commissions)
    └── demo/              # Demo endpoints (notes, private-data)
```

### Module Pattern

Each domain module follows this pattern:

```
modules/{domain}/
├── router.ts              # Hono router (route definitions; validation schemas
│                          # imported from src/schema/{domain})
├── service.ts             # Business logic (optional, for complex domains)
└── index.ts               # Barrel export (optional)
```

For larger modules with sub-domains:

```
modules/{domain}/
├── router.ts              # Domain aggregator router
├── {subdomain}/
│   ├── router.ts          # Sub-router
│   └── service.ts         # (optional)
└── ...
```

### Schema Organization

All Zod validation schemas (and the domain value vocabularies they consume)
live in `src/schema/`, mirroring the `modules/` layout. Routers and services
import from there; `schema/` never imports back from `modules/`:

- `schema/shared.ts` — cross-domain schemas exported via the `schema` barrel:
  - `idParam` — standard ID parameter schema
  - `paginationSchema` — default pagination (page + pageSize)
  - `createPaginationSchema(max, default)` — custom pagination
- `schema/{domain}.ts` — domain-specific schemas (`schema/user.ts`,
  `schema/billing.ts`, `schema/referral.ts`, ...), including domain
  vocabularies born for validation (`PostType`/`POST_TYPE_VALUES`,
  `TICKET_STATUS`/`TICKET_STATUS_VALUES`, ...)
- `schema/{domain}/{subdomain}.ts` — mirrors sub-domain routers
  (`schema/content/posts.ts`, `schema/admin/overview.ts`, `schema/support/tickets.ts`, ...)
- `schema/mcp.ts` — MCP tool input schemas (`mcpPaginationSchema`,
  ticket/order tools; use plain `z.number()` — MCP args are already
  native JSON — and carry `.describe()` strings for the model)

Domain schema files use locally-scoped names (`listQuery`, `createBody`, ...);
they are imported from their specific path (not the barrel) to avoid
cross-domain name collisions:

```ts
// modules/admin/overview/router.ts
import { idParam } from "../../../schema"; // shared barrel
import { inviteBatchBody, listQuery } from "../../../schema/admin/overview";
```

## Commands

| Task                      | Command                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| **Install deps**          | `pnpm install`                                                                               |
| **Env templates init**    | `pnpm env:init` (`scripts/setup-env.mjs`)                                                    |
| **Preflight check**       | `pnpm doctor` (`scripts/doctor.mjs`)                                                         |
| **Dev (all)**             | `pnpm dev`                                                                                   |
| **Dev (per app)**         | `pnpm dev:web` / `dev:desktop` / `dev:extension` / `dev:mobile` / `dev:mini-app` / `dev:cli` |
| **Build (all/specific)**  | `pnpm build` / `pnpm build:web` (`build:*` exists for every app)                             |
| **Lint / Format**         | `pnpm lint` / `pnpm format`                                                                  |
| **Lint fix / Format fix** | `pnpm lint:fix` / `pnpm format:fix`                                                          |
| **Test (all/specific)**   | `pnpm test` / `pnpm --filter web test`                                                       |
| **Test coverage**         | `pnpm test:coverage`                                                                         |
| **Type check**            | `pnpm check-types`                                                                           |
| **DB generate**           | `pnpm db:generate` (uses `drizzle.config.local.ts`)                                          |
| **DB migrate**            | `pnpm db:migrate` (local D1) / `pnpm -F web db:migrate:prod` (`drizzle.config.ts`)           |
| **DB seed (local)**       | `pnpm db:seed` (`apps/web/scripts/seed-local.mjs`)                                           |
| **Deploy (web)**          | `pnpm deploy` / `pnpm --filter web run deploy`                                               |

## Environment

`apps/web/.env` is the single environment source for the whole monorepo
(copy `apps/web/.env.example`; there is no root `.env`). `apps/web/.env.production.example`
is the production counterpart (same keys, production values): a checklist for
`wrangler.jsonc` vars + `wrangler secret put` on Cloudflare. The web app runs
in workerd everywhere (official `@cloudflare/vite-plugin`), so dev runtime
server vars come from `apps/web/.dev.vars` (copy `.dev.vars.example`), while
build-time `VITE_*` still come from `.env` via Vite. Vite's `.env.development` /
`.env.production` are intentionally unused. Every entry point loads env itself:

- `apps/web` — Vite for the client; the server entry (`src/server.ts`, built
  via `@cloudflare/vite-plugin` with `main: @tanstack/react-start/server-entry`)
  imports the in-app Hono backend (`src/api`) directly; api code reads the
  official Workers `env` (bindings, vars, secrets) from `cloudflare:workers` via
  `src/api/lib/env.ts` — no manual wiring (the better-auth server in
  `src/api/modules/auth/server.ts` initializes its db adapter at module top
  level, so the binding must exist regardless of import order). Vite `.env` is
  loaded for `VITE_*` at build time; runtime vars come from wrangler
  `vars`/secrets and `.dev.vars` in dev. Drizzle-kit configs live at the
  apps/web root (`db:generate` needs no env; `db:migrate:prod` reads
  CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_DATABASE_ID / CLOUDFLARE_API_TOKEN
  injected by CI — see apps/web/.env.production.example); the runtime db client
  (`src/api/db/server.ts`) is D1-only: it reads the `DB` binding from the
  `cloudflare:workers` env (see `src/api/lib/env.ts`; rolldown cannot resolve
  `cloudflare:*` statically, so the import stays dynamic there)
- extension / mobile / mini-app — their build entries (`wxt.config.ts`,
  `scripts/env.mjs`, `config/index.ts`)

The CLI is a standalone package: pass
`OPENSTARTER_API_URL=http://localhost:3000` when running `dev:cli` locally.

Required variables:

- `VITE_APP_URL` — web app origin (also the API origin). Read directly from
  `process.env` by better-auth's `baseURL`, SSR canonical URLs, email links and
  every app's derived API base; missing value falls back to
  `http://localhost:3000` locally. There are no aliases — this is the only key

Database: one D1 binding (`DB`) everywhere — web runs in workerd for dev, build
and deploy (official `@cloudflare/vite-plugin`), so bindings come from
`wrangler.jsonc` directly. There is no connection-string env key; tests run
against in-memory miniflare D1 (`src/api/db/testing`). D1 rejects SQL
`BEGIN`/`SAVEPOINT`, so `db.transaction()` is unavailable — use `db.batch()`
for atomic multi-statement writes (it is the only atomicity primitive on D1). The db layer is
internal to `src/api` (server-only) — only backend code may import it; the
server-side entries (`src/api/index.ts`, `src/api/internal.ts`,
`src/api/modules/auth/index.ts`) carry `@tanstack/react-start/server-only`
guards so client code cannot pull the backend chain into the browser bundle.
(non-atomic callback, callers stay idempotent).

Extension / mobile / mini-app / cli / desktop read the web app address from
`apps/web/.env` at build time; `OPENSTARTER_API_URL`
stays available as an explicit override for CI/deployments. See apps/web
(server-side: better-auth, payment providers, credits, referral)
and the per-app auth clients (client-side) for app-specific env vars.

## Code Conventions

- **Language**: TypeScript, functional/declarative, no classes
- **Validation**: Zod schemas at system boundaries
- **Naming**: `isLoading`, `hasError`, `handleClick` for booleans/handlers
- **Error handling**: Guard clauses, early returns; structured error responses
- **Immutability**: Never mutate; always return new objects/arrays
- **File organization**: ~200-400 lines per file, max 800
- **API responses**: Consistent envelope (`code`, `message`, `data`, `page`/`total` for pagination)

## Key Patterns

### RPC Type Safety

The API uses Hono RPC for end-to-end type safety on the web client:

```ts
// Backend: export the Hono app type
export type AppType = typeof routes;

// Web client: always go through the pre-typed factory in @/api/client —
// never `hc<AppType>` + `import type { AppType }` directly.
import { hcWithType } from "@/api/client";

const client = hcWithType(apiBaseUrl);

// Full autocomplete from schema to UI
const { data } = await client.api.user.orders.$get({ query: { page: "1" } });
```

`@/api/client` also applies `ApplyGlobalResponse`, so error responses
(`{ code: -1, message }` on 401/403/404/409/422/500) are typed. The web client uses a
relative base (`/`) and falls back to an in-process `app.fetch` bridge on the server
(`apps/web/src/server.ts` + `lib/rpc-bridge.ts`) so SSR loader prefetch carries cookies.

The other clients (extension / mobile / mini-app / cli / desktop) do not share
the web backend: each hand-rolls a thin in-app fetch layer (`{ get, post }` returning
the raw response, plus local response types and `{ code, message, data }` envelope
unwrapping) — see `apps/mobile/src/lib/api.ts`, `apps/extension/src/lib/api.ts`,
`apps/mini-app/src/services/client.ts`, `apps/cli/src/lib/api-client.ts`,
`apps/desktop/src/main/api-proxy.ts`.

### Client Feature Modules (`apps/web/src/modules/*`)

Client-side counterparts of the server domains — **not** the same thing as
`src/api/modules/*` (server routers/services). Each domain folder holds:

```
modules/{domain}/
├── lib/api.ts             # queryOptions/mutationOptions factories + query key factory,
│                          # built on the typed client in @/lib/api (unwrapQuery/
│                          # unwrapMutation/withAbort) and @/api/client types
└── components/            # domain-specific UI (optional)
```

Current domains: auth, user, admin, checkout, dashboard, device, referral,
tickets. Route loaders prefetch these factories (`queryClient.prefetchQuery`)
and components consume them with `useQuery`/`useMutation`; invalidate through
`mutation.meta.invalidates` (handled in `src/api/client/query-client.ts`).

### Better-Auth

- Server setup in `apps/web/src/api/modules/auth/server.ts` (betterAuth() runs
  at module top level; `src/api` is the sole db consumer)
- Web client in `apps/web/src/lib/auth-client.ts` (uses fetch/cookies);
  extension has its own inlined client in `apps/extension/src/lib/auth-client.ts`
- Mobile client in `apps/mobile/src/lib/auth-client.ts` (@better-auth/expo);
  Taro client in `apps/mini-app/src/lib/auth-client.ts` (better-auth/client)
- Shared access-control definitions in `apps/web/src/shared/rbac.ts`
  (`platformAc`/`platformRoles` — imported by both the api rbac middleware
  and the web admin client)
- All OAuth, passkey, 2FA configured at init time

### Billing Lifecycle

- `order` — one-time purchases
- `subscription` — recurring (lifecycle: active → canceled → expired)
- `credit` — points with expiration + consumption history (FIFO)
- Webhook handlers in `apps/web/src/api/modules/billing/payment/`

## Recent Optimizations (Phase 2 & 3)

### Phase 2: Module Reorganization

- Moved top-level service folders into `modules/` for domain cohesion
- Each domain now colocates router + service (e.g., `modules/user/router.ts` + `modules/user/service.ts`)
- Enables isolated testing and clear ownership per domain

### Phase 3: Schema Centralization

- Extracted repeated schemas to `src/schema/shared.ts` (pagination, idParam)
- All domain-specific validation schemas now live under `src/schema/`
  (mirroring `modules/`), alongside the domain value vocabularies they
  consume — routers and services import from `schema/`, never the reverse
- Eliminates schema duplication across modules (e.g., admin/referral router
  and service shared one `manualCreateBody` definition)

## Testing

- **Unit tests** — colocated as `.test.ts` next to source
- **Property tests** — property tests are colocated as `*.property.test.ts` next to the source they cover, written as plain parameterized tests (no extra libraries)
- **Coverage** — CI runs `turbo run test:coverage` (single pass, no separate test job), which executes each app's own `test:coverage` — so the thresholds that actually gate CI are the per-app ones. `apps/web/vitest.config.ts` enforces statements 30 / branches 23 / functions 25 / lines 30 over `src/**/*.{ts,tsx}` (measured 33.63 / 26.33 / 28.32 / 33.46); raise them as the suites grow. The root `vitest.config.ts` thresholds (10%) stay a coarse floor only: its aggregate spans all six apps, five of which are frozen with near-zero coverage, and a root-level `vitest --coverage` run does not currently apply the per-app jsdom setup. Long-term goal is 80%+ for critical paths (auth, billing, api — all three suites run in the web app's `api` vitest project since the auth-server/billing-web merge).
- **docs/** is git-ignored (local-only notes; operations plans included). Do not expect it in CI or a fresh clone.

Run specific test:

```bash
pnpm --filter web test -- src/api/modules/status/status.test.ts
```

## Deployment

Apps share one Hono backend at `/api/*`. Deploy patterns:

- **Web**: Cloudflare Workers via `@cloudflare/vite-plugin` (`pnpm --filter web deploy`)
- **Desktop**: electron-builder auto-update
- **Mobile**: EAS (Expo Application Services)
- **Extension**: CRX3 (Chrome Web Store)
- **CLI**: npm registry or scoped binary
- **Mini-App**: WeChat MP

Database migrations: drizzle-kit only generates SQL (`db:generate`); applying
runs through wrangler — `pnpm db:migrate` (`wrangler d1 migrations apply DB
--local`) locally and `db:migrate:prod` (drizzle-kit d1-http) against the
cloud database (drizzle-kit config lives in `apps/web`).

Auth rate limiting: `/api/auth/*` uses Better-Auth's built-in D1-backed rate
limiter (`src/api/modules/auth/server.ts`) configured with the path rules in
`src/api/modules/auth/rate-limit-rules.ts` (`customRules`), enabled automatically
in all non-test environments.

## Troubleshooting

| Issue                   | Fix                                                                                |
| ----------------------- | ---------------------------------------------------------------------------------- |
| Env vars not loaded     | Create `apps/web/.env`; each entry point reads it (see Environment above)          |
| Module resolution fails | `rm -rf node_modules && pnpm install`                                              |
| Type errors in IDE      | `pnpm check-types`; restart TS server                                              |
| Tests fail on import    | Verify app path alias in `tsconfig.json` (web/mobile/mini-app use `@/*` → `src/*`) |
