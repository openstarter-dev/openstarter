import { getUuid } from "@/shared/id";
import type { Database } from "../../db/server";
import { inviteCode, subscription, user } from "../../db/schema";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import {
  closeAuthTestDatabase,
  createAuthTestDatabase,
  resetAuthTestDatabase,
} from "../../test/auth-test-database";
import { getCurrentSubscription } from "../billing/subscriptions";
import { SubscriptionStatus } from "../billing/payment/types";
import { getUserPlan, redeemInviteCode } from "./invite-codes/service";
import { isLoopbackAppUrl, mobileSchemeOrigin, parseOriginList } from "./lib/utils";
import {
  AUTH_RATE_LIMIT_DEFAULT,
  AUTH_RATE_LIMIT_RULES,
  authRateLimitBindingAvailable,
  normalizeAuthPath,
  resolveAuthRateLimitRule,
} from "./rate-limit-rules";

const state = vi.hoisted(() => ({
  database: undefined as Database | undefined,
  env: {} as Record<string, unknown>,
}));

vi.mock("../../db/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../db/server")>();
  return {
    ...actual,
    db: () => {
      if (!state.database) {
        throw new Error("auth test database not initialized");
      }
      return state.database;
    },
  };
});

vi.mock("../../lib/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/env")>();
  return {
    ...actual,
    env: state.env,
    readEnv: (key: string) => {
      const val = state.env[key];
      return typeof val === "string" ? val : actual.readEnv(key);
    },
  };
});

function clearBindings(): void {
  for (const k of Object.keys(state.env)) {
    delete state.env[k];
  }
}

describe("auth security and plan-gating property invariants", () => {
  beforeAll(async () => {
    state.database = await createAuthTestDatabase();
  });

  afterAll(async () => {
    if (state.database) {
      await closeAuthTestDatabase(state.database);
    }
  });

  beforeEach(async () => {
    clearBindings();
    if (state.database) {
      await resetAuthTestDatabase(state.database);
    }
  });

  it("normalizeAuthPath + resolveAuthRateLimitRule prevents path/case obfuscation from downgrading strict endpoints", () => {
    const strictTargets = [
      "/api/auth/request-password-reset",
      "/API/AUTH//Request-Password-Reset/",
      "https://example.com/api/auth///request-password-reset///?foo=1",
    ];
    for (const raw of strictTargets) {
      const rule = resolveAuthRateLimitRule(normalizeAuthPath(raw));
      expect(rule.binding).toBe("AUTH_RATE_LIMIT_STRICT");
    }

    const signInTargets = [
      "/api/auth/sign-in/email",
      "/api/auth//Sign-In/Email/",
      "/api/auth/two-factor/verify-totp",
      "/api/auth/Two-Factor/Verify-Backup-Code/",
    ];
    for (const raw of signInTargets) {
      const rule = resolveAuthRateLimitRule(normalizeAuthPath(raw));
      expect(rule.binding).toBe("AUTH_RATE_LIMIT_SIGNIN");
    }
  });

  it("authRateLimitBindingAvailable returns true iff ALL 4 required bindings exist (exhaustive 2^4 = 16 subsets)", () => {
    const requiredBindings = Array.from(
      new Set([
        AUTH_RATE_LIMIT_DEFAULT.binding,
        ...Object.values(AUTH_RATE_LIMIT_RULES).map((r) => r.binding),
      ]),
    );
    const totalSubsets = 1 << requiredBindings.length;

    for (let mask = 0; mask < totalSubsets; mask += 1) {
      clearBindings();
      for (let idx = 0; idx < requiredBindings.length; idx += 1) {
        if ((mask & (1 << idx)) !== 0) {
          state.env[requiredBindings[idx]!] = { limit: async () => ({ success: true }) };
        }
      }
      expect(authRateLimitBindingAvailable()).toBe(mask === totalSubsets - 1);
    }
  });

  it("getUserPlan and getCurrentSubscription agree on entitled statuses across all SubscriptionStatus values", async () => {
    const database = state.database!;
    const entitled = new Set<string>([
      SubscriptionStatus.ACTIVE,
      SubscriptionStatus.PENDING_CANCEL,
      SubscriptionStatus.TRIALING,
    ]);

    for (const status of Object.values(SubscriptionStatus)) {
      const userId = `u-${status}`;
      await database
        .insert(user)
        .values({ email: `${userId}@example.com`, id: userId, name: userId });
      await database.insert(subscription).values({
        currentPeriodEnd: new Date(Date.now() + 86_400_000),
        currentPeriodStart: new Date(),
        id: getUuid(),
        paymentProvider: "stripe",
        status,
        subscriptionId: `sub-${status}`,
        subscriptionNo: `subno-${status}`,
        userId,
      });

      const current = await getCurrentSubscription(userId);
      const plan = await getUserPlan(userId);

      if (entitled.has(status)) {
        expect(current?.status).toBe(status);
        expect(plan.plan).toBe("member");
      } else {
        expect(current).toBeUndefined();
        expect(plan.plan).toBe("none");
      }
    }
  });

  it("redeemInviteCode never exceeds maxUses under concurrent redemptions", async () => {
    const database = state.database!;
    const maxUses = 2;
    const code = "CONCUR123456";
    await database.insert(inviteCode).values({
      code,
      createdAt: new Date(),
      id: getUuid(),
      maxUses,
      trialDays: 14,
      usedCount: 0,
    });

    const userIds = ["inv-1", "inv-2", "inv-3", "inv-4", "inv-5"];
    for (const id of userIds) {
      await database.insert(user).values({ email: `${id}@example.com`, id, name: id });
    }

    const results = await Promise.all(userIds.map((userId) => redeemInviteCode({ code, userId })));
    const successes = results.filter((r) => r.ok).length;
    const [storedCode] = await database.select().from(inviteCode).where(eq(inviteCode.code, code));

    expect(successes).toBeLessThanOrEqual(maxUses);
    expect(storedCode?.usedCount).toBe(successes);
    expect(storedCode?.usedCount).toBeLessThanOrEqual(maxUses);
  });

  it("origin and scheme helpers preserve deduplication and safe fallback invariants", () => {
    expect(parseOriginList(" https://a.com , https://a.com, ,https://b.com ")).toEqual([
      "https://a.com",
      "https://b.com",
    ]);
    expect(parseOriginList(undefined)).toEqual([]);

    expect(isLoopbackAppUrl("http://localhost:3000")).toBe(true);
    expect(isLoopbackAppUrl("http://127.0.0.1:8787")).toBe(true);
    expect(isLoopbackAppUrl("https://evil.localhost.com")).toBe(false);

    expect(mobileSchemeOrigin(" MyApp-1 ")).toBe("myapp-1://");
    expect(mobileSchemeOrigin("1invalid")).toBe("openstarter://");
    expect(mobileSchemeOrigin("javascript:")).toBe("openstarter://");
  });
});
