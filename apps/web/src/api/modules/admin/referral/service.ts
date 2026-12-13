import { and, count, desc, eq } from "drizzle-orm";

import { CommissionStatus, getReferralConfig, grant, type ReferralConfig } from "../../billing";
import { getUuid } from "@/shared/id";
import { logger } from "@/shared/logger";

import { commission, referral, referralRelation } from "../../../db/schema";
import { db } from "../../../db/server";

import { manualCreateBody } from "../../../schema/admin/referral";
import { generateReferralCode } from "../../referral/service";

export async function settleCommission(params: {
  adminUserId: string;
  commissionId: string;
  note?: string;
}): Promise<{
  error?: "NOT_FOUND" | "NOT_PENDING" | "GRANT_FAILED";
  ok: boolean;
  transactionNo?: string;
}> {
  const { adminUserId, commissionId, note } = params;
  const deterministicTxNo = `commission-settle:${commissionId}`;
  const database = db();

  // Persist deterministic transactionNo and optional note on atomic claim to prevent double grants.
  // 在原子抢占时同步写入确定性 transactionNo 与可选 note，消除第 3 次回写导致的重复发分风险。
  const [claimed] = await database
    .update(commission)
    .set({
      settledAt: new Date(),
      settledBy: adminUserId,
      status: CommissionStatus.SETTLED,
      transactionNo: deterministicTxNo,
      ...(note !== undefined ? { note } : {}),
    })
    .where(and(eq(commission.id, commissionId), eq(commission.status, CommissionStatus.PENDING)))
    .returning();

  if (!claimed) {
    const [row] = await database
      .select()
      .from(commission)
      .where(eq(commission.id, commissionId))
      .limit(1);
    if (!row) return { error: "NOT_FOUND", ok: false };
    return { error: "NOT_PENDING", ok: false };
  }

  try {
    const granted = await grant({
      credits: claimed.commissionCredits,
      description: `Referral commission for order ${claimed.orderNo}`,
      idempotent: true,
      orderNo: claimed.orderNo,
      scene: "referral",
      transactionNo: deterministicTxNo,
      userId: claimed.referrerId,
    });
    const resolvedTxNo = granted?.transactionNo ?? deterministicTxNo;
    if (resolvedTxNo !== deterministicTxNo) {
      await database
        .update(commission)
        .set({ transactionNo: resolvedTxNo })
        .where(eq(commission.id, commissionId));
    }
    return { ok: true, transactionNo: resolvedTxNo };
  } catch (err) {
    await database
      .update(commission)
      .set({
        settledAt: null,
        settledBy: null,
        status: CommissionStatus.PENDING,
        transactionNo: null,
      })
      .where(eq(commission.id, commissionId));
    logger.error("[referral] 结算发分失败，已回滚为 pending", err);
    return { error: "GRANT_FAILED", ok: false };
  }
}

export async function voidCommission(params: {
  commissionId: string;
}): Promise<{ error?: "NOT_FOUND" | "NOT_PENDING"; ok: boolean }> {
  const { commissionId } = params;
  const [claimed] = await db()
    .update(commission)
    .set({ status: CommissionStatus.VOID })
    .where(and(eq(commission.id, commissionId), eq(commission.status, CommissionStatus.PENDING)))
    .returning();

  if (!claimed) {
    const [row] = await db()
      .select()
      .from(commission)
      .where(eq(commission.id, commissionId))
      .limit(1);
    if (!row) return { error: "NOT_FOUND", ok: false };
    return { error: "NOT_PENDING", ok: false };
  }
  return { ok: true };
}

export async function manualCreateCommission(
  input: unknown,
): Promise<{ error?: string; ok: boolean; data?: { id: string } }> {
  const body = manualCreateBody.parse(input);
  const id = getUuid();

  const [inserted] = await db()
    .insert(commission)
    .values({
      baseAmount: body.baseAmount,
      baseCurrency: "usd",
      commissionCredits: Math.round((body.baseAmount * body.rate) / 10000),
      id,
      note: "manual",
      orderNo: body.orderNo,
      rate: body.rate,
      referredUserId: body.referredUserId,
      referrerId: body.referrerId,
      status: CommissionStatus.PENDING,
    })
    .onConflictDoNothing({ target: commission.orderNo })
    .returning();

  if (inserted) {
    return { ok: true, data: { id: inserted.id } };
  }

  const [existing] = await db()
    .select()
    .from(commission)
    .where(eq(commission.orderNo, body.orderNo))
    .limit(1);
  return { ok: true, data: { id: existing!.id } };
}

export async function setCustomRate(params: {
  userId: string;
  customRate: number | null;
}): Promise<{ ok: boolean }> {
  const { userId, customRate } = params;

  const [existing] = await db().select().from(referral).where(eq(referral.userId, userId)).limit(1);

  if (!existing) {
    const code = generateReferralCode();
    await db()
      .insert(referral)
      .values({ code, customRate, id: getUuid(), userId })
      .onConflictDoNothing();
    return { ok: true };
  }

  await db().update(referral).set({ customRate }).where(eq(referral.userId, userId));
  return { ok: true };
}

export interface ListCommissionsParams {
  page: number;
  pageSize: number;
  status?: string;
}

export interface ListCommissionsResult {
  items: (typeof commission.$inferSelect)[];
  total: number;
}

export async function listCommissions(
  params: ListCommissionsParams,
): Promise<ListCommissionsResult> {
  const { page, pageSize, status } = params;
  const database = db();
  const where = status ? eq(commission.status, status) : undefined;

  const [items, totalRows] = await database.batch([
    database
      .select()
      .from(commission)
      .where(where)
      .orderBy(desc(commission.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    database.select({ value: count() }).from(commission).where(where),
  ]);

  return { items, total: Number(totalRows[0]?.value ?? 0) };
}

export interface ListRelationsParams {
  page: number;
  pageSize: number;
}

export interface ListRelationsResult {
  items: (typeof referralRelation.$inferSelect)[];
  total: number;
}

export async function listRelations(params: ListRelationsParams): Promise<ListRelationsResult> {
  const { page, pageSize } = params;
  const database = db();

  const [items, totalRows] = await database.batch([
    database
      .select()
      .from(referralRelation)
      .orderBy(desc(referralRelation.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    database.select({ value: count() }).from(referralRelation),
  ]);

  return { items, total: Number(totalRows[0]?.value ?? 0) };
}

export async function getReferralConfigForAdmin(): Promise<ReferralConfigResult> {
  const cfg = await getReferralConfig();
  return { ok: true, data: cfg };
}

export interface ReferralConfigResult {
  ok: boolean;
  data: ReferralConfig;
}
