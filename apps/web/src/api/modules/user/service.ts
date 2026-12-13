import { CreditStatus } from "../billing/credits";
import { apikey, credit, order, user as userTable } from "../../db/schema";
import { db } from "../../db/server";
import { and, count, desc, eq, gt, gte, isNull, or, sql } from "drizzle-orm";

export type UserOrder = typeof order.$inferSelect;

export interface UserProfile {
  createdAt: Date | null;
  email: string;
  id: string;
  name: string;
}

const profileSelect = {
  createdAt: userTable.createdAt,
  email: userTable.email,
  id: userTable.id,
  name: userTable.name,
} as const;

function toProfileView(row: {
  createdAt: Date | null;
  email: string;
  id: string;
  name: string | null;
}): UserProfile {
  return {
    createdAt: row.createdAt,
    email: row.email,
    id: row.id,
    name: row.name ?? "",
  };
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const row = await db()
    .select(profileSelect)
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1)
    .then((rows) => rows[0]);
  return row ? toProfileView(row) : null;
}

export async function updateUserProfile(
  userId: string,
  input: { name: string },
): Promise<UserProfile | null> {
  const updated = await db()
    .update(userTable)
    .set({ name: input.name })
    .where(eq(userTable.id, userId))
    .returning(profileSelect)
    .then((rows) => rows[0]);
  return updated ? toProfileView(updated) : null;
}

export interface DashboardTrendPoint {
  consumed: number;
  date: string;
  granted: number;
}

export interface DashboardSpendTotal {
  currency: string;
  total: number;
}

export interface DashboardStats {
  activeApiKeys: number;
  creditsConsumed30d: number;
  creditsGranted30d: number;
  ordersCount: number;
  paidOrdersCount: number;
  spendTotal: DashboardSpendTotal | null;
  trend: DashboardTrendPoint[];
}

export interface ListUserOrdersParams {
  page: number;
  pageSize: number;
  userId: string;
}

export interface ListUserOrdersResult {
  items: UserOrder[];
  total: number;
}

export async function listUserOrders(params: ListUserOrdersParams): Promise<ListUserOrdersResult> {
  const { userId, page, pageSize } = params;
  const database = db();
  const where = and(eq(order.userId, userId), isNull(order.deletedAt));

  const [items, totalRows] = await database.batch([
    database
      .select()
      .from(order)
      .where(where)
      .orderBy(desc(order.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    database.select({ value: count() }).from(order).where(where),
  ]);

  return { items, total: totalRows[0]?.value ?? 0 };
}

const DASHBOARD_WINDOW_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const toNumber = (value: unknown): number => {
  const parsed = typeof value === "number" ? value : Number.parseInt(String(value ?? "0"), 10);
  return Number.isNaN(parsed) ? 0 : Math.abs(parsed);
};

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const database = db();
  const nowMs = Date.now();
  const windowStart = new Date(nowMs - DASHBOARD_WINDOW_DAYS * MS_PER_DAY);

  const creditWindow = and(
    eq(credit.userId, userId),
    gte(credit.createdAt, windowStart),
    eq(credit.status, CreditStatus.ACTIVE),
  );
  const dayBucket = sql<string>`date(${credit.createdAt} / 1000, 'unixepoch')`;

  // Aggregate daily credit totals in SQLite and execute all 3 queries in one D1 batch.
  // 在 SQLite 中按日聚合 30 天积分流水，并通过单次 D1 batch() 并行返回全部仪表盘数据。
  const [trendRows, orderGroups, apikeyRows] = await database.batch([
    database
      .select({
        day: dayBucket,
        granted: sql<number>`coalesce(sum(case when ${credit.transactionType} = 'grant' then abs(${credit.credits}) else 0 end), 0)`,
        consumed: sql<number>`coalesce(sum(case when ${credit.transactionType} = 'consume' then abs(${credit.credits}) else 0 end), 0)`,
      })
      .from(credit)
      .where(creditWindow)
      .groupBy(dayBucket),
    database
      .select({
        currency: order.currency,
        ordersCount: count(),
        paidCount: sql<number>`coalesce(sum(case when ${order.status} = 'paid' then 1 else 0 end), 0)`,
        paidTotal: sql<number>`coalesce(sum(case when ${order.status} = 'paid' then ${order.amount} else 0 end), 0)`,
        lastPaidAt: sql<
          number | null
        >`max(case when ${order.status} = 'paid' then ${order.createdAt} end)`,
      })
      .from(order)
      .where(and(eq(order.userId, userId), isNull(order.deletedAt)))
      .groupBy(order.currency),
    database
      .select({ value: count() })
      .from(apikey)
      .where(
        and(
          eq(apikey.referenceId, userId),
          eq(apikey.enabled, true),
          or(isNull(apikey.expiresAt), gt(apikey.expiresAt, new Date(nowMs))),
        ),
      ),
  ]);

  const byDay = new Map<string, { consumed: number; granted: number }>();
  let creditsGranted30d = 0;
  let creditsConsumed30d = 0;
  for (const row of trendRows) {
    const granted = toNumber(row.granted);
    const consumed = toNumber(row.consumed);
    byDay.set(row.day, { consumed, granted });
    creditsGranted30d += granted;
    creditsConsumed30d += consumed;
  }

  const trend: DashboardTrendPoint[] = Array.from({ length: DASHBOARD_WINDOW_DAYS }, (_, index) => {
    const date = toDateKey(new Date(nowMs - (DASHBOARD_WINDOW_DAYS - 1 - index) * MS_PER_DAY));
    const row = byDay.get(date);
    return {
      consumed: row ? row.consumed : 0,
      date,
      granted: row ? row.granted : 0,
    };
  });

  let ordersCount = 0;
  let paidOrdersCount = 0;
  let latestPaidAt = Number.NEGATIVE_INFINITY;
  let spendTotal: DashboardSpendTotal | null = null;

  for (const group of orderGroups) {
    const paidCount = toNumber(group.paidCount);
    ordersCount += toNumber(group.ordersCount);
    paidOrdersCount += paidCount;

    const lastPaidAt = group.lastPaidAt === null ? undefined : Number(group.lastPaidAt);
    if (lastPaidAt !== undefined && lastPaidAt > latestPaidAt) {
      latestPaidAt = lastPaidAt;
      spendTotal = {
        currency: group.currency.toUpperCase(),
        total: toNumber(group.paidTotal),
      };
    }
  }

  return {
    activeApiKeys: toNumber(apikeyRows[0]?.value),
    creditsConsumed30d: creditsConsumed30d,
    creditsGranted30d: creditsGranted30d,
    ordersCount,
    paidOrdersCount,
    spendTotal,
    trend,
  };
}
