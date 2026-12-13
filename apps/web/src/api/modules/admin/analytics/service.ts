import { credit, order, subscription, user } from "../../../db/schema";
import { db } from "../../../db/server";
import { sql } from "drizzle-orm";

export interface AdminMetrics {
  creditsConsumed: number;
  orderCount: number;
  subscriptionCount: number;
  userCount: number;
}

function toCount(value: unknown): number {
  const num = Number(value ?? 0);
  return Number.isFinite(num) ? num : 0;
}

function toConsumedTotal(total: unknown): number {
  const num = Number(total ?? 0);
  return Number.isFinite(num) ? Math.abs(num) : 0;
}

export async function getAdminMetrics(): Promise<AdminMetrics> {
  const database = db();
  // Collapse 4 independent table queries into 1 scalar-subquery round-trip on D1.
  // 将 4 次独立表统计合并为单条标量子查询，把 D1 往返从 4 RTT 降为 1 RTT。
  const [row] = await database
    .select({
      userCount: sql<number>`(select count(*) from ${user})`,
      orderCount: sql<number>`(select count(*) from ${order})`,
      subscriptionCount: sql<number>`(select count(*) from ${subscription})`,
      creditsConsumed: sql<number>`(select coalesce(sum(${credit.credits}), 0) from ${credit} where ${credit.transactionType} = 'consume' and ${credit.status} = 'active')`,
    })
    .from(sql`(select 1)`);

  return {
    creditsConsumed: toConsumedTotal(row?.creditsConsumed),
    orderCount: toCount(row?.orderCount),
    subscriptionCount: toCount(row?.subscriptionCount),
    userCount: toCount(row?.userCount),
  };
}
