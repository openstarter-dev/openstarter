// Unified Drizzle schema barrel re-exporting all domain table definitions.
// Drizzle 数据库表定义统一出口（按领域拆分于 ./tables/*，对外导入路径保持兼容）。

export * from "./tables/auth";
export * from "./tables/billing";
export * from "./tables/content";
export * from "./tables/referral";
export * from "./tables/support";
