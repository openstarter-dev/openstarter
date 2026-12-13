import { createHmac } from "node:crypto";

import type { Database } from "../../../db/server";
import {
  commission,
  credit,
  order,
  referral,
  referralRelation,
  subscription,
} from "../../../db/schema";
import { getUuid } from "@/shared/id";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import {
  closeBillingTestDatabase,
  createBillingTestDatabase,
  resetBillingTestDatabase,
} from "../../../test/billing-test-database";
import { PRODUCT_CATALOG, resolveProduct, resolveProductByIapId } from "../products";
import { OrderStatus } from "./checkout";
import { verifyRevenueCatWebhook } from "./revenuecat";
import { PaymentEventType, PaymentStatus, SubscriptionCycleType } from "./types";
import { handlePaymentEvent } from "./webhook";

const state = vi.hoisted(() => ({
  database: undefined as Database | undefined,
}));

vi.mock("../../../db/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../db/server")>();
  return {
    ...actual,
    db: () => {
      if (!state.database) {
        throw new Error("billing test database not initialized");
      }
      return state.database;
    },
  };
});

function signRevenueCat(secret: string, timestamp: string, rawBody: string): string {
  const digest = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  return `t=${timestamp},v1=${digest}`;
}

describe("webhook and payment security property invariants", () => {
  beforeAll(async () => {
    state.database = await createBillingTestDatabase();
  });

  afterAll(async () => {
    if (state.database) {
      await closeBillingTestDatabase(state.database);
    }
  });

  beforeEach(async () => {
    if (state.database) {
      await resetBillingTestDatabase(state.database);
    }
  });

  it("checkout & renewal webhooks are strictly idempotent under concurrent replay", async () => {
    const database = state.database!;
    await database.insert(referral).values({ code: "WHREF1", id: "r1", userId: "referrer" });
    await database.insert(referralRelation).values({
      code: "WHREF1",
      id: "rel1",
      referredUserId: "buyer",
      referrerId: "referrer",
    });

    const orderNo = "ORD-PROP-WH-1";
    await database.insert(order).values({
      amount: 2900,
      checkoutInfo: "{}",
      creditsAmount: 5000,
      creditsValidDays: 30,
      currency: "usd",
      id: getUuid(),
      orderNo,
      paymentProvider: "stripe",
      productId: "pro_monthly",
      productName: "Pro",
      status: OrderStatus.CREATED,
      userEmail: "buyer@test.com",
      userId: "buyer",
    });

    const now = new Date();
    const periodEnd = new Date(now.getTime() + 30 * 86_400_000);
    const checkoutEvent = {
      eventResult: null,
      eventType: PaymentEventType.CHECKOUT_SUCCESS,
      paymentSession: {
        metadata: { order_no: orderNo },
        paymentInfo: {
          paidAt: now,
          paymentAmount: 2900,
          paymentCurrency: "usd",
          transactionId: "txn_checkout_prop_1",
        },
        paymentStatus: PaymentStatus.SUCCESS,
        provider: "stripe",
        subscriptionId: "sub_prop_1",
        subscriptionInfo: {
          currentPeriodEnd: periodEnd,
          currentPeriodStart: now,
          status: "active",
          subscriptionId: "sub_prop_1",
        },
      },
    } as const;

    await Promise.all(Array.from({ length: 5 }, () => handlePaymentEvent(checkoutEvent, "stripe")));

    expect(await database.select().from(subscription)).toHaveLength(1);
    expect(await database.select().from(credit)).toHaveLength(1);
    expect(await database.select().from(commission)).toHaveLength(1);
    const [paidOrder] = await database.select().from(order).where(eq(order.orderNo, orderNo));
    expect(paidOrder?.status).toBe(OrderStatus.PAID);

    // Concurrent renewal replay with identical transactionId creates at most 1 renewal order & 1 credit grant.
    // 同一交易号的并发续费 Webhook 重放最多创建 1 条续费订单和 1 笔续费积分。
    const renewalEvent = {
      eventResult: null,
      eventType: PaymentEventType.PAYMENT_SUCCESS,
      paymentSession: {
        metadata: { order_no: orderNo },
        paymentInfo: {
          paidAt: now,
          paymentAmount: 2900,
          paymentCurrency: "usd",
          subscriptionCycleType: SubscriptionCycleType.RENEWAL,
          transactionId: "txn_renewal_prop_1",
        },
        paymentStatus: PaymentStatus.SUCCESS,
        provider: "stripe",
        subscriptionId: "sub_prop_1",
        subscriptionInfo: {
          currentPeriodEnd: new Date(periodEnd.getTime() + 30 * 86_400_000),
          currentPeriodStart: periodEnd,
          status: "active",
          subscriptionId: "sub_prop_1",
        },
      },
    } as const;

    await Promise.all(Array.from({ length: 5 }, () => handlePaymentEvent(renewalEvent, "stripe")));

    expect(await database.select().from(order)).toHaveLength(2);
    expect(await database.select().from(credit)).toHaveLength(2);
  });

  it("verifyRevenueCatWebhook rejects non-numeric timestamp prefixes, malformed hex, stale timestamps, and tampered bodies", () => {
    const secret = "rc_secret_key";
    const nowSec = Math.floor(Date.now() / 1000);
    const body = JSON.stringify({ event: { type: "RENEWAL" } });

    const validSig = signRevenueCat(secret, String(nowSec), body);
    expect(verifyRevenueCatWebhook({ rawBody: body, secret, signature: validSig })).toBe(true);

    // Trailing non-digit characters in timestamp or non-hex suffix in v1 must fail.
    // 时间戳尾部混入非数字或签名尾部混入非十六进制字符时必须拒绝。
    const badTs = signRevenueCat(secret, `${nowSec}junk`, body);
    expect(verifyRevenueCatWebhook({ rawBody: body, secret, signature: badTs })).toBe(false);
    expect(verifyRevenueCatWebhook({ rawBody: body, secret, signature: `${validSig}zz` })).toBe(
      false,
    );
    expect(
      verifyRevenueCatWebhook({
        rawBody: body,
        secret,
        signature: signRevenueCat(secret, String(nowSec - 600), body),
      }),
    ).toBe(false);
    expect(verifyRevenueCatWebhook({ rawBody: `${body} `, secret, signature: validSig })).toBe(
      false,
    );
  });

  it("server product catalog resolves every declared product and IAP id consistently", () => {
    for (const entry of PRODUCT_CATALOG) {
      expect(resolveProduct(entry.productId)).toEqual(entry);
      if (entry.iapProductId) {
        expect(resolveProductByIapId(entry.iapProductId)).toEqual(entry);
      }
    }
    expect(resolveProduct("__unknown__")).toBeUndefined();
    expect(resolveProductByIapId("__unknown__")).toBeUndefined();
  });
});
