import { sql, type SQL } from "drizzle-orm";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";

export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function containsLike(column: AnySQLiteColumn, raw: string): SQL {
  return sql`${column} like ${`%${escapeLikePattern(raw)}%`} escape '\\'`;
}
