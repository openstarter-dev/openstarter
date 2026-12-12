import {
  createCheckout,
  getPaymentManager,
  handlePaymentEvent,
  type PaymentEvent,
  type PaymentOrder,
  PaymentProviderUnavailableError,
} from "./payment";
import {
  configureRevenueCatProducts,
  mapRevenueCatEvent,
  SIGNATURE_HEADER,
  verifyRevenueCatWebhook,
} from "./payment/revenuecat";
import { logger } from "@openstarter/shared/logger";

import { readBooleanEnv, readEnv } from "../../lib/env";
import { type ProductEntry, resolveProduct, resolveProductByIapId } from "./products";

export const REVENUECAT_PROVIDER = "revenuecat";

configureRevenueCatProducts((iapProductId) => {
  const entry = resolveProductByIapId(iapProductId);
  if (!entry) {
    return undefined;
  }
  return {
    amount: entry.amount,
    credits: entry.credits,
    creditsValidDays: entry.creditsValidDays,
    currency: entry.currency,
    interval: entry.interval,
    intervalCount: entry.intervalCount,
    planName: entry.planName,
    productId: entry.productId,
    productName: entry.productName,
  };
});

export interface StartCheckoutParams {
  origin: string;
  productId: string;
  provider?: string;
  userEmail?: string;
  userId: string;
}

export type CheckoutResult =
  | { checkout: Awaited<ReturnType<typeof createCheckout>>; ok: true }
  | { message: string; ok: false; reason: "provider_unavailable" | "unknown_product" };

function buildPaymentOrder(product: ProductEntry, origin: string): PaymentOrder {
  const paymentOrder: PaymentOrder = {
    cancelUrl: `${origin}/pricing`,
    description: product.productName,
    price: { amount: product.amount, currency: product.currency },
    productId: product.productId,
    successUrl: `${origin}/dashboard?checkout=success`,
    type: product.type,
  };

  if (product.type === "subscription") {
    paymentOrder.plan = {
      interval: product.interval ?? "month",
      intervalCount: product.intervalCount,
      name: product.planName ?? product.productName,
    };
  }

  return paymentOrder;
}

export async function startCheckout(params: StartCheckoutParams): Promise<CheckoutResult> {
  const { origin, productId, provider, userEmail, userId } = params;

  const product = resolveProduct(productId);
  if (!product) {
    return {
      message: `unknown product: ${productId}`,
      ok: false,
      reason: "unknown_product",
    };
  }

  const paymentOrder = buildPaymentOrder(product, origin);

  try {
    const checkout = await createCheckout({
      credits: product.credits,
      creditsValidDays: product.creditsValidDays,
      paymentOrder,
      planName: product.planName,
      productName: product.productName,
      provider,
      userEmail,
      userId,
    });
    return { checkout, ok: true };
  } catch (error) {
    if (error instanceof PaymentProviderUnavailableError) {
      return { message: error.message, ok: false, reason: "provider_unavailable" };
    }
    throw error;
  }
}

export type WebhookResult =
  | { message: string; ok: false; status: 400 | 401 | 500 }
  | { ok: true };

export async function processPaymentWebhook(
  providerName: string,
  request: Request,
): Promise<WebhookResult> {
  const manager = await getPaymentManager();
  const provider = manager.getProvider(providerName);
  if (!provider) {
    logger.warn(`[webhook] provider unavailable, rejecting callback: ${providerName}`);
    return { message: "unauthorized", ok: false, status: 401 };
  }

  let event: PaymentEvent;
  try {
    event = await provider.getPaymentEvent({ req: request });
  } catch (error) {
    logger.warn(
      `[webhook] signature verification failed: ${providerName} - ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    return { message: "invalid webhook signature", ok: false, status: 401 };
  }

  try {
    await handlePaymentEvent(event, providerName);
  } catch (error) {
    // Return 500 on transient processing errors so payment providers schedule automatic retries.
    // 事件处理出现瞬时内部异常时返回 500，确保支付渠道正常触发自动重试而非误判鉴权失败。
    logger.error(
      `[webhook] event handling failed: ${providerName} - ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    return { message: "webhook processing failed", ok: false, status: 500 };
  }

  return { ok: true };
}

export async function processRevenueCatWebhook(request: Request): Promise<WebhookResult> {
  const rawBody = await request.text();
  const signature = request.headers.get(SIGNATURE_HEADER) || "";

  const secret = readEnv("REVENUECAT_WEBHOOK_SECRET");
  if (!(readBooleanEnv("REVENUECAT_ENABLED", false) && secret)) {
    logger.warn("[webhook] revenuecat disabled or secret missing, rejecting callback");
    return { message: "unauthorized", ok: false, status: 401 };
  }

  if (!verifyRevenueCatWebhook({ rawBody, secret, signature })) {
    logger.warn("[webhook] revenuecat signature verification failed");
    return { message: "invalid webhook signature", ok: false, status: 401 };
  }

  let payload: Parameters<typeof mapRevenueCatEvent>[0];
  try {
    payload = JSON.parse(rawBody) as Parameters<typeof mapRevenueCatEvent>[0];
  } catch (error) {
    logger.warn(
      `[webhook] revenuecat invalid json payload: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    return { message: "invalid webhook payload", ok: false, status: 400 };
  }

  try {
    await mapRevenueCatEvent(payload);
  } catch (error) {
    logger.error(
      `[webhook] revenuecat event handling failed: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
    return { message: "webhook processing failed", ok: false, status: 500 };
  }

  return { ok: true };
}
