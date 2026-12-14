// Billing order, subscription, and FIFO credit ledger tables.
// 订单（order）、订阅（subscription）与 FIFO 积分账本（credit）数据表定义。

import { sql } from "drizzle-orm";
import { index, integer, text, uniqueIndex } from "drizzle-orm/sqlite-core";

import { user } from "./auth";
import { sqliteNowMs, table } from "./common";

export const order = table(
  "order",
  {
    amount: integer("amount").notNull(),
    callbackUrl: text("callback_url"),
    checkoutInfo: text("checkout_info").notNull(),
    checkoutResult: text("checkout_result"),
    checkoutUrl: text("checkout_url"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    creditsAmount: integer("credits_amount"),
    creditsValidDays: integer("credits_valid_days"),
    currency: text("currency").notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
    description: text("description"),
    discountAmount: integer("discount_amount"),
    discountCode: text("discount_code"),
    discountCurrency: text("discount_currency"),
    id: text("id").primaryKey(),
    invoiceId: text("invoice_id"),
    invoiceUrl: text("invoice_url"),
    orderNo: text("order_no").unique().notNull(),
    paidAt: integer("paid_at", { mode: "timestamp_ms" }),
    paymentAmount: integer("payment_amount"),
    paymentCurrency: text("payment_currency"),
    paymentEmail: text("payment_email"),
    paymentInterval: text("payment_interval"),
    paymentProductId: text("payment_product_id"),
    paymentProvider: text("payment_provider").notNull(),
    paymentResult: text("payment_result"),
    paymentSessionId: text("payment_session_id"),
    paymentType: text("payment_type"),
    paymentUserId: text("payment_user_id"),
    paymentUserName: text("payment_user_name"),
    planName: text("plan_name"),
    productId: text("product_id"),
    productName: text("product_name"),
    status: text("status").notNull(),
    subscriptionId: text("subscription_id"),
    subscriptionNo: text("subscription_no"),
    subscriptionResult: text("subscription_result"),
    transactionId: text("transaction_id"),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sqliteNowMs)
      .$onUpdate(() => new Date())
      .notNull(),
    userEmail: text("user_email"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [
    index("idx_order_user_status_payment_type").on(t.userId, t.status, t.paymentType),
    // Partial unique index prevents duplicate renewal/webhook orders per provider transaction.
    // 部分唯一索引防止同一支付渠道交易号并发重放时产生重复订单。
    uniqueIndex("uq_order_transaction_provider")
      .on(t.transactionId, t.paymentProvider)
      .where(sql`${t.transactionId} is not null`),
    // Index paymentSessionId used by webhook order lookup.
    // 为 Webhook 订单匹配查询的 payment_session_id 字段建立索引。
    index("idx_order_payment_session_id").on(t.paymentSessionId),
    index("idx_order_created_at").on(t.createdAt),
  ],
);

export const subscription = table(
  "subscription",
  {
    amount: integer("amount"),
    billingUrl: text("billing_url"),
    canceledAt: integer("canceled_at", { mode: "timestamp_ms" }),
    canceledEndAt: integer("canceled_end_at", { mode: "timestamp_ms" }),
    canceledReason: text("canceled_reason"),
    canceledReasonType: text("canceled_reason_type"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    creditsAmount: integer("credits_amount"),
    creditsValidDays: integer("credits_valid_days"),
    currency: text("currency"),
    currentPeriodEnd: integer("current_period_end", { mode: "timestamp_ms" }),
    currentPeriodStart: integer("current_period_start", {
      mode: "timestamp_ms",
    }),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
    description: text("description"),
    id: text("id").primaryKey(),
    interval: text("interval"),
    intervalCount: integer("interval_count"),
    paymentProductId: text("payment_product_id"),
    paymentProvider: text("payment_provider").notNull(),
    paymentUserId: text("payment_user_id"),
    planName: text("plan_name"),
    productId: text("product_id"),
    productName: text("product_name"),
    status: text("status").notNull(),
    subscriptionId: text("subscription_id").notNull(),
    subscriptionNo: text("subscription_no").unique().notNull(),
    subscriptionResult: text("subscription_result"),
    trialPeriodDays: integer("trial_period_days"),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sqliteNowMs)
      .$onUpdate(() => new Date())
      .notNull(),
    userEmail: text("user_email"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [
    index("idx_subscription_user_status_interval").on(t.userId, t.status, t.interval),
    index("idx_subscription_provider_id").on(t.subscriptionId, t.paymentProvider),
    index("idx_subscription_created_at").on(t.createdAt),
  ],
);

export const credit = table(
  "credit",
  {
    consumedDetail: text("consumed_detail"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    credits: integer("credits").notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
    description: text("description"),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
    id: text("id").primaryKey(),
    metadata: text("metadata"),
    orderNo: text("order_no"),
    remainingCredits: integer("remaining_credits").notNull().default(0),
    status: text("status").notNull(),
    subscriptionNo: text("subscription_no"),
    transactionNo: text("transaction_no").unique().notNull(),
    transactionScene: text("transaction_scene"),
    transactionType: text("transaction_type").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sqliteNowMs)
      .$onUpdate(() => new Date())
      .notNull(),
    userEmail: text("user_email"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [
    index("idx_credit_consume_fifo").on(
      t.userId,
      t.status,
      t.transactionType,
      t.remainingCredits,
      t.expiresAt,
    ),
    index("idx_credit_order_no").on(t.orderNo),
    index("idx_credit_subscription_no").on(t.subscriptionNo),
  ],
);

export type Order = typeof order.$inferSelect;
export type NewOrder = typeof order.$inferInsert;
export type Subscription = typeof subscription.$inferSelect;
export type NewSubscription = typeof subscription.$inferInsert;
export type Credit = typeof credit.$inferSelect;
export type NewCredit = typeof credit.$inferInsert;
