// Auth, RBAC organization, passkey, 2FA, API key, and invite-code tables.
// 认证、会话、组织团队、通行密钥、双因素验证、API 密钥与邀请码数据表定义。

import { index, integer, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { sqliteNowMs, table } from "./common";

export const user = table(
  "user",
  {
    banExpires: integer("ban_expires", { mode: "timestamp_ms" }),
    banned: integer("banned", { mode: "boolean" }).default(false),
    banReason: text("ban_reason"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    email: text("email").notNull().unique(),
    emailVerified: integer("email_verified", { mode: "boolean" }).default(false).notNull(),
    id: text("id").primaryKey(),
    image: text("image"),
    ip: text("ip").notNull().default(""),
    isAnonymous: integer("is_anonymous", { mode: "boolean" }).default(false),
    locale: text("locale").notNull().default(""),
    name: text("name").notNull(),
    role: text("role").default("user").notNull(),
    twoFactorEnabled: integer("two_factor_enabled", {
      mode: "boolean",
    }).default(false),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sqliteNowMs)
      .$onUpdate(() => new Date())
      .notNull(),
    utmSource: text("utm_source").notNull().default(""),
  },
  (t) => [index("idx_user_name").on(t.name), index("idx_user_created_at").on(t.createdAt)],
);

export const session = table(
  "session",
  {
    activeOrganizationId: text("active_organization_id"),
    activeTeamId: text("active_team_id"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    id: text("id").primaryKey(),
    impersonatedBy: text("impersonated_by"),
    ipAddress: text("ip_address"),
    token: text("token").notNull().unique(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sqliteNowMs)
      .$onUpdate(() => new Date())
      .notNull(),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("idx_session_user_expires").on(t.userId, t.expiresAt)],
);

export const account = table(
  "account",
  {
    accessToken: text("access_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", {
      mode: "timestamp_ms",
    }),
    accountId: text("account_id").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    id: text("id").primaryKey(),
    idToken: text("id_token"),
    password: text("password"),
    providerId: text("provider_id").notNull(),
    refreshToken: text("refresh_token"),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", {
      mode: "timestamp_ms",
    }),
    scope: text("scope"),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sqliteNowMs)
      .$onUpdate(() => new Date())
      .notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [
    index("idx_account_user_id").on(t.userId),
    index("idx_account_provider_account").on(t.providerId, t.accountId),
  ],
);

export const verification = table(
  "verification",
  {
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sqliteNowMs)
      .$onUpdate(() => new Date())
      .notNull(),
    value: text("value").notNull(),
  },
  (t) => [index("idx_verification_identifier").on(t.identifier)],
);

export const rateLimit = table(
  "rate_limit",
  {
    count: integer("count").notNull(),
    id: text("id").primaryKey(),
    key: text("key").notNull().unique(),
    lastRequest: integer("last_request").notNull(),
  },
  // Index lastRequest so periodic expired-row sweeps avoid full table scans.
  // 为 last_request 建立索引，避免限流过期清理触发全表扫描。
  (t) => [index("idx_rate_limit_last_request").on(t.lastRequest)],
);

export const passkey = table(
  "passkey",
  {
    aaguid: text("aaguid"),
    backedUp: integer("backed_up", { mode: "boolean" }).notNull(),
    counter: integer("counter").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }),
    credentialID: text("credential_id").notNull(),
    deviceType: text("device_type").notNull(),
    id: text("id").primaryKey(),
    name: text("name"),
    publicKey: text("public_key").notNull(),
    transports: text("transports"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [
    index("idx_passkey_user_id").on(t.userId),
    index("idx_passkey_credential_id").on(t.credentialID),
  ],
);

export const twoFactor = table(
  "two_factor",
  {
    backupCodes: text("backup_codes").notNull(),
    failedVerificationCount: integer("failed_verification_count").default(0),
    id: text("id").primaryKey(),
    lockedUntil: integer("locked_until", { mode: "timestamp_ms" }),
    secret: text("secret").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    verified: integer("verified", { mode: "boolean" }).default(true),
  },
  (t) => [
    index("idx_two_factor_secret").on(t.secret),
    index("idx_two_factor_user_id").on(t.userId),
  ],
);

export const organization = table(
  "organization",
  {
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    id: text("id").primaryKey(),
    logo: text("logo"),
    metadata: text("metadata"),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
  },
  (t) => [index("idx_organization_slug").on(t.slug)],
);

export const member = table(
  "member",
  {
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [
    index("idx_member_organization_id").on(t.organizationId),
    index("idx_member_user_id").on(t.userId),
  ],
);

export const invitation = table(
  "invitation",
  {
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    email: text("email").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    id: text("id").primaryKey(),
    inviterId: text("inviter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    role: text("role"),
    status: text("status").notNull().default("pending"),
    teamId: text("team_id"),
  },
  (t) => [
    index("idx_invitation_organization_id").on(t.organizationId),
    index("idx_invitation_email").on(t.email),
  ],
);

export const team = table(
  "team",
  {
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    id: text("id").primaryKey(),
    memberCount: integer("member_count").default(0).notNull(),
    name: text("name").notNull(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).$onUpdate(() => new Date()),
  },
  (t) => [index("idx_team_organization_id").on(t.organizationId)],
);

export const teamMember = table(
  "team_member",
  {
    createdAt: integer("created_at", { mode: "timestamp_ms" }),
    id: text("id").primaryKey(),
    membershipKey: text("membership_key").unique(),
    teamId: text("team_id")
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [
    index("idx_team_member_team_id").on(t.teamId),
    index("idx_team_member_user_id").on(t.userId),
  ],
);

export const deviceCode = table(
  "device_code",
  {
    clientId: text("client_id"),
    deviceCode: text("device_code").notNull().unique(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    id: text("id").primaryKey(),
    lastPolledAt: integer("last_polled_at", { mode: "timestamp_ms" }),
    pollingInterval: integer("polling_interval"),
    scope: text("scope"),
    status: text("status").notNull(),
    userCode: text("user_code").notNull(),
    userId: text("user_id"),
  },
  (t) => [
    uniqueIndex("uq_device_code_user_code").on(t.userCode),
    index("idx_device_code_status").on(t.status),
  ],
);

export const apikey = table(
  "apikey",
  {
    configId: text("config_id").notNull().default("default"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    enabled: integer("enabled", { mode: "boolean" }).default(true).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
    id: text("id").primaryKey(),
    key: text("key").notNull(),
    lastRefillAt: integer("last_refill_at", { mode: "timestamp_ms" }),
    lastRequest: integer("last_request", { mode: "timestamp_ms" }),
    metadata: text("metadata"),
    name: text("name"),
    permissions: text("permissions"),
    prefix: text("prefix"),
    rateLimitEnabled: integer("rate_limit_enabled", { mode: "boolean" }).default(true).notNull(),
    rateLimitMax: integer("rate_limit_max").default(10).notNull(),
    rateLimitTimeWindow: integer("rate_limit_time_window").default(86400000).notNull(),
    referenceId: text("reference_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    refillAmount: integer("refill_amount"),
    refillInterval: integer("refill_interval"),
    remaining: integer("remaining"),
    requestCount: integer("request_count").default(0).notNull(),
    start: text("start"),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sqliteNowMs)
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index("idx_apikey_reference_id").on(t.referenceId),
    index("idx_apikey_key").on(t.key),
    index("idx_apikey_config_id").on(t.configId),
  ],
);

export const inviteCode = table(
  "invite_code",
  {
    code: text("code").notNull().unique(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    createdBy: text("created_by").references(() => user.id),
    expiresAt: integer("expires_at", { mode: "timestamp" }),
    id: text("id").primaryKey(),
    maxUses: integer("max_uses").notNull().default(1),
    note: text("note").default(""),
    trialDays: integer("trial_days").notNull().default(15),
    usedCount: integer("used_count").notNull().default(0),
  },
  (t) => [index("idx_invite_code_code").on(t.code)],
);

export const userInvite = table(
  "user_invite",
  {
    activatedAt: integer("activated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    id: text("id").primaryKey(),
    inviteCodeId: text("invite_code_id")
      .notNull()
      .references(() => inviteCode.id),
    trialEndsAt: integer("trial_ends_at", { mode: "timestamp" }).notNull(),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => user.id),
  },
  (t) => [
    index("idx_user_invite_user").on(t.userId),
    index("idx_user_invite_code").on(t.inviteCodeId),
  ],
);

export type User = typeof user.$inferSelect;
export type Session = typeof session.$inferSelect;
export type InviteCode = typeof inviteCode.$inferSelect;
