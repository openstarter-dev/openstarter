import { commission, credit, referral, referralRelation, user } from "../../../db/schema";
import type { Database } from "../../../db/server";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import {
  closeBillingTestDatabase,
  createBillingTestDatabase,
  resetBillingTestDatabase,
} from "../../../test/billing-test-database";
import { settleCommission } from "../../admin/referral/service";
import { bindReferral, getOrCreateReferralCode } from "../../referral/service";
import { calcCommissionCredits, resolveRate } from "./commission";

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

function createRng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4_294_967_296;
  };
}

async function seedUsers(database: Database, ids: string[]): Promise<void> {
  for (const id of ids) {
    await database.insert(user).values({
      email: `${id}@example.com`,
      id,
      name: id,
    });
  }
}

describe("referral and commission property invariants", () => {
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

  it("calcCommissionCredits is non-negative, finite, and monotone in both amount and rate", () => {
    const rng = createRng(0xc0a1155);

    expect(calcCommissionCredits(Number.NaN, 1000)).toBe(0);
    expect(calcCommissionCredits(1000, Number.POSITIVE_INFINITY)).toBe(0);
    expect(calcCommissionCredits(-500, 1000)).toBe(0);
    expect(calcCommissionCredits(500, -10)).toBe(0);

    for (let i = 0; i < 150; i += 1) {
      const a1 = Math.floor(rng() * 100_000);
      const a2 = a1 + Math.floor(rng() * 100_000);
      const r1 = Math.floor(rng() * 5001);
      const r2 = r1 + Math.floor(rng() * (5001 - r1));

      const c11 = calcCommissionCredits(a1, r1);
      const c21 = calcCommissionCredits(a2, r1);
      const c12 = calcCommissionCredits(a1, r2);

      expect(c11).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(c11)).toBe(true);
      expect(c21).toBeGreaterThanOrEqual(c11);
      expect(c12).toBeGreaterThanOrEqual(c11);

      expect(resolveRate(null, r1)).toBe(r1);
      expect(resolveRate(undefined, r1)).toBe(r1);
      expect(resolveRate(r2, r1)).toBe(r2);
    }
  });

  it("enforces strict 1-level acyclic referral DAG across reverse-order bindings and concurrent mutual races", async () => {
    const database = state.database!;
    const userIds = ["u0", "u1", "u2", "u3", "u4", "u5"];
    await seedUsers(database, userIds);
    const codes = new Map<string, string>();
    for (const id of userIds) {
      codes.set(id, await getOrCreateReferralCode(id));
    }

    // Reverse second-level attack: B -> C succeeds, then A -> B must be rejected.
    // 逆向二级链路攻击：先 B -> C 成功，再尝试 A -> B 必须被拒绝。
    expect((await bindReferral({ code: codes.get("u1")!, userId: "u2" })).ok).toBe(true);
    const reverseSecondLevel = await bindReferral({ code: codes.get("u0")!, userId: "u1" });
    expect(reverseSecondLevel.ok).toBe(false);
    expect(reverseSecondLevel.error).toBe("NO_SECOND_LEVEL");

    // Concurrent mutual race: u3 <-> u4 must produce at most one directed edge, zero cycles.
    // 并发互绑竞态：u3 <-> u4 最多只能成立一条有向边，绝不能形成环。
    await Promise.all([
      bindReferral({ code: codes.get("u3")!, userId: "u4" }),
      bindReferral({ code: codes.get("u4")!, userId: "u3" }),
    ]);

    const rng = createRng(0xda91);
    for (let i = 0; i < 40; i += 1) {
      const referrer = userIds[Math.floor(rng() * userIds.length)]!;
      const referred = userIds[Math.floor(rng() * userIds.length)]!;
      await bindReferral({ code: codes.get(referrer)!, userId: referred });
    }

    const relations = await database.select().from(referralRelation);
    const inDegree = new Map<string, number>();
    const referrers = new Set<string>();
    const referredSet = new Set<string>();

    for (const rel of relations) {
      expect(rel.referrerId).not.toBe(rel.referredUserId);
      inDegree.set(rel.referredUserId, (inDegree.get(rel.referredUserId) ?? 0) + 1);
      referrers.add(rel.referrerId);
      referredSet.add(rel.referredUserId);
    }

    for (const deg of inDegree.values()) {
      expect(deg).toBeLessThanOrEqual(1);
    }
    // No node can be both a referrer and a referred user (strict depth <= 1, acyclic).
    // 任何节点不得同时出现在推荐人与被推荐人集合中（严格单层深度 <= 1 且无环）。
    for (const node of referrers) {
      expect(referredSet.has(node)).toBe(false);
    }
  });

  it("settleCommission grants credits at most once across retries and persists optional note", async () => {
    const database = state.database!;
    await seedUsers(database, ["admin", "referrer", "buyer"]);
    await database.insert(referral).values({ code: "REFCODE1", id: "ref-row", userId: "referrer" });

    await database.run(sql`
      insert into commission (id, order_no, referrer_id, referred_user_id, base_amount, base_currency, rate, commission_credits, status)
      values ('comm-prop-1', 'ORD-PROP-1', 'referrer', 'buyer', 5000, 'usd', 1000, 500, 'pending')
    `);

    const settled = await Promise.all([
      settleCommission({ adminUserId: "admin", commissionId: "comm-prop-1", note: "payout-ok" }),
      settleCommission({ adminUserId: "admin", commissionId: "comm-prop-1", note: "retry" }),
    ]);

    const okCount = settled.filter((r) => r.ok).length;
    expect(okCount).toBe(1);

    const [row] = await database.select().from(commission).where(eq(commission.id, "comm-prop-1"));
    expect(row?.status).toBe("settled");
    expect(row?.note).toBe("payout-ok");
    expect(row?.transactionNo).toBe("commission-settle:comm-prop-1");

    const grantedRows = await database.select().from(credit).where(eq(credit.userId, "referrer"));
    expect(grantedRows).toHaveLength(1);
    expect(grantedRows[0]?.credits).toBe(500);
  });
});
