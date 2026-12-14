// CMS taxonomy and post tables.
// 内容管理分类（taxonomy）与文章（post）数据表定义。

import { index, integer, text } from "drizzle-orm/sqlite-core";

import { user } from "./auth";
import { sqliteNowMs, table } from "./common";

export const taxonomy = table(
  "taxonomy",
  {
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
    description: text("description"),
    icon: text("icon"),
    id: text("id").primaryKey(),
    image: text("image"),
    parentId: text("parent_id"),
    slug: text("slug").unique().notNull(),
    sort: integer("sort").default(0).notNull(),
    status: text("status").notNull(),
    title: text("title").notNull(),
    type: text("type").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sqliteNowMs)
      .$onUpdate(() => new Date())
      .notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("idx_taxonomy_type_status").on(t.type, t.status)],
);

export const post = table(
  "post",
  {
    authorImage: text("author_image"),
    authorName: text("author_name"),
    categories: text("categories"),
    content: text("content"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(sqliteNowMs).notNull(),
    deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
    description: text("description"),
    id: text("id").primaryKey(),
    image: text("image"),
    parentId: text("parent_id"),
    slug: text("slug").unique().notNull(),
    sort: integer("sort").default(0).notNull(),
    status: text("status").notNull(),
    tags: text("tags"),
    title: text("title"),
    type: text("type").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .default(sqliteNowMs)
      .$onUpdate(() => new Date())
      .notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("idx_post_type_status").on(t.type, t.status)],
);

export type Taxonomy = typeof taxonomy.$inferSelect;
export type NewTaxonomy = typeof taxonomy.$inferInsert;
export type Post = typeof post.$inferSelect;
export type NewPost = typeof post.$inferInsert;
