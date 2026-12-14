// Referral codes, attribution relations, and commission settlement tables.
// 推广邀请码（referral）、归因关系（referral_relation）与返佣结算（commission）数据表定义。

import { index, integer, text } from "drizzle-orm/sqlite-core";

import { user } from "./auth";
import { sqliteNowMs, table } from "./common";

export const referral = table(
  "referral",
  {
    code: text("code").notNull().unique(),

    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    customRate: integer("custom_rate"),
    id: text("id").primaryKey(),
    note: text("note").default(""),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => user.id),
  },
  (t) => [index("idx_referral_code").on(t.code)],
);

export const referralRelation = table(
  "referral_relation",
  {
    code: text("code").notNull(),

    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    id: text("id").primaryKey(),
    referrerId: text("referrer_id")
      .notNull()
      .references(() => user.id),
    referredUserId: text("referred_user_id")
      .notNull()
      .unique()
      .references(() => user.id),
  },
  (t) => [
    index("idx_referral_relation_referrer").on(t.referrerId),
    index("idx_referral_relation_code").on(t.code),
  ],
);

export const commission = table(
  "commission",
  {
    baseAmount: integer("base_amount").notNull(),
    baseCurrency: text("base_currency"),
    cashAmount: integer("cash_amount"),
    commissionCredits: integer("commission_credits").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    id: text("id").primaryKey(),
    note: text("note"),
    orderNo: text("order_no").notNull().unique(),
    rate: integer("rate").notNull(),
    referredUserId: text("referred_user_id")
      .notNull()
      .references(() => user.id),
    referrerId: text("referrer_id")
      .notNull()
      .references(() => user.id),
    settledAt: integer("settled_at", { mode: "timestamp_ms" }),
    settledBy: text("settled_by"),
    status: text("status").notNull(),
    transactionNo: text("transaction_no"),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
  },
  (t) => [
    index("idx_commission_referrer_status").on(t.referrerId, t.status),
    index("idx_commission_status").on(t.status),
  ],
);

export type Referral = typeof referral.$inferSelect;
