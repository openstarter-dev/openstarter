// Shared SQLite table helper and millisecond timestamp expression for Drizzle schemas.
// Drizzle SQLite 表定义公共基元与统一毫秒级当前时间 SQL 表达式。

import { sql } from "drizzle-orm";
import { sqliteTable } from "drizzle-orm/sqlite-core";

export const table = sqliteTable;

export const sqliteNowMs = sql`(cast((julianday('now') - 2440587.5)*86400000 as integer))`;
