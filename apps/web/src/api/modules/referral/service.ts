import { commission, referral, referralRelation } from "../../db/schema";
import { db } from "../../db/server";
import { generateRandomCode, getUuid } from "@/shared/id";
import { count, desc, eq, sql } from "drizzle-orm";

export const BindReferralError = {
  ALREADY_REFERRED: "ALREADY_REFERRED",
  INVALID_CODE: "INVALID_CODE",
  NO_SECOND_LEVEL: "NO_SECOND_LEVEL",
  SELF_REFERRAL: "SELF_REFERRAL",
} as const;
export type BindReferralError = (typeof BindReferralError)[keyof typeof BindReferralError];

const REFERRAL_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const REFERRAL_CODE_LENGTH = 8;

/**
 * Generate an 8-character CSPRNG referral code from the shared unambiguous alphabet.
 * 使用加密安全随机数与无歧义字母表生成 8 位推荐码。
 */
export function generateReferralCode(): string {
  return generateRandomCode(REFERRAL_CODE_ALPHABET, REFERRAL_CODE_LENGTH);
}

export async function getOrCreateReferralCode(userId: string): Promise<string> {
  const [existing] = await db().select().from(referral).where(eq(referral.userId, userId)).limit(1);
  if (existing) return existing.code;
  const code = generateReferralCode();
  await db().insert(referral).values({ code, id: getUuid(), userId }).onConflictDoNothing();
  const [row] = await db().select().from(referral).where(eq(referral.userId, userId)).limit(1);
  return row ? row.code : code;
}

export async function bindReferral(params: {
  code: string;
  userId: string;
}): Promise<{ error?: BindReferralError; ok: boolean }> {
  const { code, userId } = params;
  const database = db();
  const [codeRow] = await database.select().from(referral).where(eq(referral.code, code)).limit(1);
  if (!codeRow) return { error: BindReferralError.INVALID_CODE, ok: false };
  if (codeRow.userId === userId) return { error: BindReferralError.SELF_REFERRAL, ok: false };

  const [myRelation] = await database
    .select({ id: referralRelation.id })
    .from(referralRelation)
    .where(eq(referralRelation.referredUserId, userId))
    .limit(1);
  if (myRelation) return { error: BindReferralError.ALREADY_REFERRED, ok: false };

  // Enforce strict 1-level referral depth in both directions (no upstream referrer, no downstream referees).
  // 双向校验单层推荐不变量：推荐人不能已有上级，且当前用户也不能已有下级（防止逆向构造二级链路）。
  const [chainConflict] = await database
    .select({ id: referralRelation.id })
    .from(referralRelation)
    .where(
      sql`${referralRelation.referredUserId} = ${codeRow.userId} or ${referralRelation.referrerId} = ${userId}`,
    )
    .limit(1);
  if (chainConflict) return { error: BindReferralError.NO_SECOND_LEVEL, ok: false };

  const relationId = getUuid();
  // Atomically guard against concurrent cycle/2-level races using SQLite conditional INSERT.
  // 使用 SQLite 条件 INSERT 原子拦截并发互绑成环或二级推荐竞态。
  await database.run(sql`
    insert or ignore into ${referralRelation} (id, referrer_id, referred_user_id, code)
    select
      ${sql.param(relationId, referralRelation.id)},
      ${sql.param(codeRow.userId, referralRelation.referrerId)},
      ${sql.param(userId, referralRelation.referredUserId)},
      ${sql.param(code, referralRelation.code)}
    where not exists (
      select 1 from ${referralRelation} where ${referralRelation.referredUserId} = ${userId}
    )
      and not exists (
      select 1 from ${referralRelation} where ${referralRelation.referredUserId} = ${codeRow.userId}
    )
      and not exists (
      select 1 from ${referralRelation} where ${referralRelation.referrerId} = ${userId}
    )
  `);

  const [created] = await database
    .select({ id: referralRelation.id })
    .from(referralRelation)
    .where(eq(referralRelation.id, relationId))
    .limit(1);
  if (created) {
    return { ok: true };
  }

  const [postRelation] = await database
    .select({ id: referralRelation.id })
    .from(referralRelation)
    .where(eq(referralRelation.referredUserId, userId))
    .limit(1);
  return {
    error: postRelation ? BindReferralError.ALREADY_REFERRED : BindReferralError.NO_SECOND_LEVEL,
    ok: false,
  };
}

export async function getMyReferralStats(userId: string): Promise<{
  pendingCredits: number;
  referredCount: number;
  settledCredits: number;
  totalCredits: number;
}> {
  const database = db();
  // Aggregate counts and credit sums inside SQLite in a single D1 batch round-trip.
  // 在 SQLite 侧直接聚合人数与分状态积分并在单次 D1 batch 中返回，避免全行拉取进内存。
  const [[countRow], [creditRow]] = await database.batch([
    database
      .select({ value: count() })
      .from(referralRelation)
      .where(eq(referralRelation.referrerId, userId)),
    database
      .select({
        pendingCredits: sql<number>`coalesce(sum(case when ${commission.status} = 'pending' then ${commission.commissionCredits} else 0 end), 0)`,
        settledCredits: sql<number>`coalesce(sum(case when ${commission.status} = 'settled' then ${commission.commissionCredits} else 0 end), 0)`,
      })
      .from(commission)
      .where(eq(commission.referrerId, userId)),
  ]);

  const referredCount = Number(countRow?.value ?? 0);
  const pendingCredits = Number(creditRow?.pendingCredits ?? 0);
  const settledCredits = Number(creditRow?.settledCredits ?? 0);
  return {
    pendingCredits,
    referredCount,
    settledCredits,
    totalCredits: pendingCredits + settledCredits,
  };
}

export interface ListCommissionsParams {
  page: number;
  pageSize: number;
  userId: string;
}

export interface ListCommissionsResult {
  items: (typeof commission.$inferSelect)[];
  total: number;
}

export async function listMyCommissions(
  params: ListCommissionsParams,
): Promise<ListCommissionsResult> {
  const { userId, page, pageSize } = params;
  const database = db();
  const where = eq(commission.referrerId, userId);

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

  return { items, total: totalRows[0]?.value ?? 0 };
}

export interface ListRelationsParams {
  page: number;
  pageSize: number;
  userId: string;
}

export interface ListRelationsResult {
  items: (typeof referralRelation.$inferSelect)[];
  total: number;
}

export async function listMyRelations(params: ListRelationsParams): Promise<ListRelationsResult> {
  const { userId, page, pageSize } = params;
  const database = db();
  const where = eq(referralRelation.referrerId, userId);

  const [items, totalRows] = await database.batch([
    database
      .select()
      .from(referralRelation)
      .where(where)
      .orderBy(desc(referralRelation.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    database.select({ value: count() }).from(referralRelation).where(where),
  ]);

  return { items, total: totalRows[0]?.value ?? 0 };
}
