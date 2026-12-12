// Reusable SQLite LIKE helpers that escape wildcard characters (% / _ / \).
// 可复用的 SQLite LIKE 查询辅助函数，自动转义用户输入中的通配符（% / _ / \）。
import { sql, type SQL } from "drizzle-orm";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";

// Escape SQLite LIKE wildcards so user input is matched literally.
// 转义 SQLite LIKE 通配符，确保用户输入按字面量匹配。
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (char) => `\\${char}`);
}

// Build a safe case-insensitive-compatible LIKE '%term%' condition with ESCAPE '\'.
// 构造带 ESCAPE '\' 的安全模糊匹配条件，防止通配符注入与意外全表匹配。
export function containsLike(column: AnySQLiteColumn, raw: string): SQL {
  return sql`${column} like ${`%${escapeLikePattern(raw)}%`} escape '\\'`;
}
