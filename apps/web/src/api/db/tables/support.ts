// Support ticket and reply message tables.
// 客服工单（ticket）与回复消息（ticket_message）数据表定义。

import { index, integer, text } from "drizzle-orm/sqlite-core";

import { user } from "./auth";
import { table } from "./common";

export const ticket = table(
  "ticket",
  {
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    id: text("id").primaryKey(),
    status: text("status").notNull().default("open"),
    title: text("title").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id),
  },
  (t) => [index("idx_ticket_user").on(t.userId), index("idx_ticket_status").on(t.status)],
);

export const ticketMessage = table(
  "ticket_message",
  {
    attachments: text("attachments").notNull().default("[]"),
    content: text("content").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
    id: text("id").primaryKey(),
    role: text("role").notNull().default("user"),
    ticketId: text("ticket_id")
      .notNull()
      .references(() => ticket.id),
    userId: text("user_id")
      .notNull()
      .references(() => user.id),
  },
  (t) => [index("idx_ticket_message_ticket").on(t.ticketId)],
);

export type Ticket = typeof ticket.$inferSelect;
export type TicketMessage = typeof ticketMessage.$inferSelect;
