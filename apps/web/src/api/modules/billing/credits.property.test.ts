import type { Database } from "../../db/server";
import { credit } from "../../db/schema";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import {
  closeBillingTestDatabase,
  createBillingTestDatabase,
  resetBillingTestDatabase,
} from "../../test/billing-test-database";
import {
  calculateCreditExpirationTime,
  consume,
  CreditStatus,
  CreditTransactionType,
  getBalance,
  grant,
  revoke,
} from "./credits";

const state = vi.hoisted(() => ({
  database: undefined as Database | undefined,
}));

vi.mock("../../db/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../db/server")>();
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

function createRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4_294_967_296;
  };
}

const USER_ID = "prop-credit-user";

describe("credits property invariants", () => {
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

  it("rejects non-positive / non-integer grant and consume inputs with zero side effects", async () => {
    await grant({ credits: 100, userId: USER_ID });

    const invalidGrants = [0, -1, -100, 1.5, Number.NaN, Number.POSITIVE_INFINITY];
    for (const bad of invalidGrants) {
      await expect(grant({ credits: bad, userId: USER_ID })).rejects.toThrow(RangeError);
    }

    const invalidConsumes = [0, -1, -50, 0.5, Number.NaN, Number.POSITIVE_INFINITY];
    for (const bad of invalidConsumes) {
      const res = await consume({ credits: bad, userId: USER_ID });
      expect(res.success).toBe(false);
    }

    await expect(getBalance(USER_ID)).resolves.toBe(100);
    const rows = await state.database!.select().from(credit).where(eq(credit.userId, USER_ID));
    expect(rows).toHaveLength(1);
  });

  it("maintains balance conservation, row bounds (0 <= remaining <= credits), and FIFO expiration across randomized operation sequences", async () => {
    const rng = createRng(0xc4ed17);
    let expectedBalance = 0;
    const activeConsumes: Array<{ amount: number; id: string }> = [];

    for (let step = 0; step < 45; step += 1) {
      const op = rng();
      if (op < 0.45) {
        const amount = 5 + Math.floor(rng() * 50);
        const expiresAt =
          rng() < 0.5 ? null : new Date(Date.now() + (1 + Math.floor(rng() * 30)) * 86_400_000);
        await grant({ credits: amount, expiresAt, userId: USER_ID });
        expectedBalance += amount;
      } else if (op < 0.85) {
        const amount = 1 + Math.floor(rng() * 70);
        const res = await consume({ credits: amount, userId: USER_ID });
        if (expectedBalance >= amount) {
          expect(res.success).toBe(true);
          expectedBalance -= amount;
          activeConsumes.push({ amount, id: res.consumedCredit!.id as string });
        } else {
          expect(res.success).toBe(false);
        }
      } else if (activeConsumes.length > 0) {
        const idx = Math.floor(rng() * activeConsumes.length);
        const target = activeConsumes.splice(idx, 1)[0]!;
        await revoke({ consumeCreditId: target.id });
        // Idempotent second revoke must not alter expected balance.
        // 幂等二次回滚不得改变账本余额。
        await revoke({ consumeCreditId: target.id });
        expectedBalance += target.amount;
      }

      await expect(getBalance(USER_ID)).resolves.toBe(expectedBalance);

      const allRows = await state.database!.select().from(credit).where(eq(credit.userId, USER_ID));
      for (const row of allRows) {
        if (
          row.transactionType === CreditTransactionType.GRANT &&
          row.status === CreditStatus.ACTIVE
        ) {
          expect(row.remainingCredits).toBeGreaterThanOrEqual(0);
          expect(row.remainingCredits).toBeLessThanOrEqual(row.credits);
        }
      }
    }
  });

  it("consumes earlier-expiring batches strictly before later-expiring and perpetual batches", async () => {
    const now = Date.now();
    const soon = await grant({
      credits: 30,
      expiresAt: new Date(now + 10_000),
      userId: USER_ID,
    });
    const later = await grant({
      credits: 40,
      expiresAt: new Date(now + 100_000),
      userId: USER_ID,
    });
    const never = await grant({
      credits: 50,
      expiresAt: null,
      userId: USER_ID,
    });

    const c1 = await consume({ credits: 45, userId: USER_ID });
    expect(c1.success).toBe(true);

    const rows = await state.database!.select().from(credit).where(eq(credit.userId, USER_ID));
    const byId = new Map(rows.map((r) => [r.id, r]));
    expect(byId.get(soon.id!)?.remainingCredits).toBe(0);
    expect(byId.get(later.id!)?.remainingCredits).toBe(25);
    expect(byId.get(never.id!)?.remainingCredits).toBe(50);
  });

  it("calculateCreditExpirationTime returns null iff creditsValidDays <= 0", () => {
    const base = new Date("2026-01-01T00:00:00Z");
    const periodEnd = new Date("2026-02-01T00:00:00Z");

    for (const days of [undefined, 0, -1, -30]) {
      expect(
        calculateCreditExpirationTime({
          creditsValidDays: days,
          currentPeriodEnd: periodEnd,
          now: base,
        }),
      ).toBeNull();
    }
    for (const days of [1, 7, 30, 365]) {
      expect(
        calculateCreditExpirationTime({ creditsValidDays: days, now: base })?.getTime(),
      ).toBeGreaterThan(base.getTime());
      expect(
        calculateCreditExpirationTime({
          creditsValidDays: days,
          currentPeriodEnd: periodEnd,
          now: base,
        }),
      ).toEqual(periodEnd);
    }
  });
});
