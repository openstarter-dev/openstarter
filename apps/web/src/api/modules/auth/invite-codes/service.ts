import type { InviteCode } from "../../../db/schema";
import { inviteCode, subscription, userInvite } from "../../../db/schema";
import { db } from "../../../db/server";
import { generateRandomCode, getUuid } from "@/shared/id";
import { NodeEnv } from "@/shared/constants";
import { createTtlCache } from "@/shared/ttl-cache";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";

import { readEnv } from "../../../lib/env";
import { CURRENT_SUBSCRIPTION_STATUSES } from "../../billing/subscriptions";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 12;

const DEFAULT_MAX_USES = 1;
const DEFAULT_TRIAL_DAYS = 15;
const MS_PER_DAY = 86_400_000;

export function generateCode(): string {
  return generateRandomCode(CODE_ALPHABET, CODE_LENGTH);
}

function buildInviteCodeValues(params: {
  code?: string;
  maxUses?: number;
  trialDays?: number;
  note?: string;
  createdBy?: string;
  expiresAt?: Date | null;
}) {
  return {
    code: params.code || generateCode(),
    createdBy: params.createdBy ?? null,
    expiresAt: params.expiresAt ?? null,
    id: getUuid(),
    maxUses: params.maxUses ?? DEFAULT_MAX_USES,
    note: params.note ?? "",
    trialDays: params.trialDays ?? DEFAULT_TRIAL_DAYS,
  };
}

export async function createInviteCode(params: {
  code?: string;
  maxUses?: number;
  trialDays?: number;
  note?: string;
  createdBy?: string;
  expiresAt?: Date | null;
}): Promise<InviteCode | undefined> {
  const [row] = await db().insert(inviteCode).values(buildInviteCodeValues(params)).returning();
  return row;
}

export function createInviteCodesBatch(params: {
  count: number;
  maxUses?: number;
  trialDays?: number;
  note?: string;
  createdBy?: string;
  expiresAt?: Date | null;
}): Promise<InviteCode[]> {
  const values = Array.from({ length: params.count }, () =>
    buildInviteCodeValues({
      createdBy: params.createdBy,
      expiresAt: params.expiresAt,
      maxUses: params.maxUses,
      note: params.note,
      trialDays: params.trialDays,
    }),
  );
  return db().insert(inviteCode).values(values).returning();
}

export function listInviteCodes(): Promise<InviteCode[]> {
  return db().select().from(inviteCode).orderBy(asc(inviteCode.createdAt));
}

export async function deleteInviteCode(id: string): Promise<void> {
  await db().delete(inviteCode).where(eq(inviteCode.id, id));
}

export interface InviteCodeValidation {
  error?: string;
  inviteCodeId?: string;
  trialDays?: number;
  valid: boolean;
}

export async function validateInviteCode(code: string): Promise<InviteCodeValidation> {
  const [row] = await db().select().from(inviteCode).where(eq(inviteCode.code, code)).limit(1);

  if (!row) {
    return { error: "Invalid invite code", valid: false };
  }
  if (row.expiresAt && row.expiresAt.getTime() <= Date.now()) {
    return { error: "Invite code has expired", valid: false };
  }
  if (row.usedCount >= row.maxUses) {
    return { error: "Invite code has been fully used", valid: false };
  }

  return { inviteCodeId: row.id, trialDays: row.trialDays, valid: true };
}

export interface RedeemResult {
  error?: string;
  ok: boolean;
  trialEndsAt?: Date;
}

async function redeemWithSqliteBatch(params: {
  code: string;
  userId: string;
  now: Date;
  row: InviteCode;
}): Promise<RedeemResult> {
  const database = db();
  const redemptionId = getUuid();
  const trialEndsAt = new Date(params.now.getTime() + params.row.trialDays * MS_PER_DAY);
  // Atomically claim one usage slot FIRST via conditional UPDATE; only insert user_invite if claimed.
  // 先通过条件 UPDATE 原子抢占邀请码使用名额，抢占成功后才插入 user_invite，彻底消除并发超卖。
  const [claimed] = await database
    .update(inviteCode)
    .set({ usedCount: sql`${inviteCode.usedCount} + 1` })
    .where(
      and(
        eq(inviteCode.code, params.code),
        sql`${inviteCode.usedCount} < ${inviteCode.maxUses}`,
        sql`(${inviteCode.expiresAt} is null or ${inviteCode.expiresAt} > ${sql.param(params.now, inviteCode.expiresAt)})`,
      ),
    )
    .returning();

  if (!claimed) {
    const [currentCode] = await database
      .select()
      .from(inviteCode)
      .where(eq(inviteCode.code, params.code))
      .limit(1);
    if (!currentCode) {
      return { error: "Invalid invite code", ok: false };
    }
    if (currentCode.expiresAt && currentCode.expiresAt.getTime() <= params.now.getTime()) {
      return { error: "Invite code has expired", ok: false };
    }
    return { error: "Invite code has been fully used", ok: false };
  }

  try {
    const [inserted] = await database
      .insert(userInvite)
      .values({
        activatedAt: params.now,
        id: redemptionId,
        inviteCodeId: claimed.id,
        trialEndsAt,
        userId: params.userId,
      })
      .onConflictDoNothing({ target: userInvite.userId })
      .returning();

    if (inserted) {
      invalidateUserPlan(params.userId);
      return { ok: true, trialEndsAt: inserted.trialEndsAt };
    }

    // Same user raced with themselves: release the extra claimed slot and return existing redemption.
    // 同一用户并发重复兑换：释放多余抢占名额并返回已有兑换记录。
    await database
      .update(inviteCode)
      .set({ usedCount: sql`max(0, ${inviteCode.usedCount} - 1)` })
      .where(eq(inviteCode.id, claimed.id));

    const [stored] = await database
      .select()
      .from(userInvite)
      .where(eq(userInvite.userId, params.userId))
      .limit(1);
    if (stored) {
      return { ok: true, trialEndsAt: stored.trialEndsAt };
    }
    return { error: "Invite code has been fully used", ok: false };
  } catch (error) {
    await database
      .update(inviteCode)
      .set({ usedCount: sql`max(0, ${inviteCode.usedCount} - 1)` })
      .where(eq(inviteCode.id, claimed.id))
      .catch(() => undefined);
    throw error;
  }
}

export async function redeemInviteCode(params: {
  userId: string;
  code: string;
}): Promise<RedeemResult> {
  const now = new Date(Date.now());
  const database = db();
  const [existing] = await database
    .select()
    .from(userInvite)
    .where(eq(userInvite.userId, params.userId))
    .limit(1);
  if (existing) {
    return { ok: true, trialEndsAt: existing.trialEndsAt };
  }

  const [row] = await database
    .select()
    .from(inviteCode)
    .where(eq(inviteCode.code, params.code))
    .limit(1);
  if (!row) {
    return { error: "Invalid invite code", ok: false };
  }
  if (row.expiresAt && row.expiresAt.getTime() <= now.getTime()) {
    return { error: "Invite code has expired", ok: false };
  }
  if (row.usedCount >= row.maxUses) {
    return { error: "Invite code has been fully used", ok: false };
  }

  return redeemWithSqliteBatch({ ...params, now, row });
}

export type UserPlan = "none" | "trial" | "expired" | "member";

export interface UserPlanResult {
  plan: UserPlan;
  trialEndsAt?: Date;
}

const PLAN_CACHE_TTL_MS = 30_000;
const planCache = createTtlCache<UserPlanResult>({ maxEntries: 1000, ttlMs: PLAN_CACHE_TTL_MS });

async function computeUserPlan(userId: string): Promise<UserPlanResult> {
  const database = db();

  const [activeSubs, invites] = await Promise.all([
    database
      .select()
      .from(subscription)
      .where(
        and(
          eq(subscription.userId, userId),
          inArray(subscription.status, [...CURRENT_SUBSCRIPTION_STATUSES]),
          isNull(subscription.deletedAt),
        ),
      )
      .limit(1),
    database.select().from(userInvite).where(eq(userInvite.userId, userId)).limit(1),
  ]);

  if (activeSubs.length > 0) {
    return { plan: "member" };
  }

  const invite = invites[0];
  if (!invite) {
    return { plan: "none" };
  }

  if (invite.trialEndsAt > new Date()) {
    return { plan: "trial", trialEndsAt: invite.trialEndsAt };
  }
  return { plan: "expired", trialEndsAt: invite.trialEndsAt };
}

export async function getUserPlan(userId: string): Promise<UserPlanResult> {
  if (readEnv("NODE_ENV") === NodeEnv.TEST) {
    return computeUserPlan(userId);
  }
  return planCache.wrap(userId, () => computeUserPlan(userId));
}

// Evict a user's cached plan immediately after billing or invite-code state changes.
// 在订阅变更或兑换邀请码后主动失效该用户的套餐内存缓存，避免 30s 权限延迟。
export function invalidateUserPlan(userId: string): void {
  planCache.delete(userId);
}
