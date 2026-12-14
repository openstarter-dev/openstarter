import { sql } from "drizzle-orm";
import { sqliteTable } from "drizzle-orm/sqlite-core";

export const table = sqliteTable;

export const sqliteNowMs = sql`(cast((julianday('now') - 2440587.5)*86400000 as integer))`;
