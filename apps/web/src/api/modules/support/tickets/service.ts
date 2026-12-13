import { type Ticket, ticket, type TicketMessage, ticketMessage, user } from "../../../db/schema";
import { db } from "../../../db/server";
import { getUuid } from "@/shared/id";
import { and, asc, count, desc, eq, inArray, or, sql, type SQL } from "drizzle-orm";

import { containsLike } from "../../../lib/sql";
import {
  TICKET_ROLE,
  TICKET_STATUS,
  type TicketRole,
  type TicketStatus,
} from "../../../schema/support/tickets";

const MAX_ATTACHMENTS = 9;
const MAX_ATTACHMENT_URL_LENGTH = 2048;
const HTTP_URL_PATTERN = /^https?:\/\//;

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export type CreateTicketParams = {
  userId: string;
  title: string;
  content: string;
  attachments?: string[];
};

export type AddMessageParams = {
  ticketId: string;
  userId: string;
  role: TicketRole;
  content: string;
  attachments?: string[];
};

export type TicketMessageView = Omit<TicketMessage, "attachments"> & {
  attachments: string[];
  userName: string | null;
  userAvatar: string | null;
};

export type UserTicketListItem = Ticket & { latestReply: string | null };

export type AdminTicketListItem = Ticket & {
  userName: string | null;
  userEmail: string | null;
  userAvatar: string | null;
  latestReply: string | null;
};

export type ListUserTicketsParams = {
  userId: string;
  page?: number;
  pageSize?: number;
  status?: TicketStatus;
  search?: string;
};

export type ListUserTicketsResult = {
  items: UserTicketListItem[];
  total: number;
};

export type ListAllTicketsParams = {
  page?: number;
  pageSize?: number;
  status?: TicketStatus;
  search?: string;
};

export type ListAllTicketsResult = {
  items: AdminTicketListItem[];
  total: number;
};

export function sanitizeAttachments(input: unknown): string[] | null {
  if (input === undefined || input === null) {
    return [];
  }
  if (!Array.isArray(input)) {
    return null;
  }
  if (input.length > MAX_ATTACHMENTS) {
    return null;
  }

  const urls: string[] = [];
  for (const item of input) {
    if (typeof item !== "string") {
      return null;
    }
    const url = item.trim();
    if (url === "" || item.length > MAX_ATTACHMENT_URL_LENGTH) {
      return null;
    }
    if (!(url.startsWith("/") || HTTP_URL_PATTERN.test(url))) {
      return null;
    }
    // Block protocol-relative URLs (//evil.com, /\evil.com) and malformed http(s) URLs.
    // 拦截协议相对路径与畸形 http(s) URL，防止开放重定向或 XSS 载荷注入。
    if (url.startsWith("//") || url.startsWith("/\\")) {
      return null;
    }
    if (HTTP_URL_PATTERN.test(url)) {
      if (url.startsWith("http:///") || url.startsWith("https:///")) {
        return null;
      }
      try {
        const parsed = new URL(url);
        if (!parsed.hostname) {
          return null;
        }
      } catch {
        return null;
      }
    }
    urls.push(url);
  }
  return urls;
}

function parseAttachments(raw: string | null): string[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export async function getTicketById(id: string): Promise<Ticket | undefined> {
  const [row] = await db().select().from(ticket).where(eq(ticket.id, id)).limit(1);
  return row;
}

export async function getTicketMessages(ticketId: string): Promise<TicketMessageView[]> {
  const rows = await db()
    .select({
      id: ticketMessage.id,
      ticketId: ticketMessage.ticketId,
      userId: ticketMessage.userId,
      role: ticketMessage.role,
      content: ticketMessage.content,
      attachments: ticketMessage.attachments,
      createdAt: ticketMessage.createdAt,
      userName: user.name,
      userAvatar: user.image,
    })
    .from(ticketMessage)
    .leftJoin(user, eq(ticketMessage.userId, user.id))
    .where(eq(ticketMessage.ticketId, ticketId))
    .orderBy(asc(ticketMessage.createdAt));

  return rows.map((row) => ({
    ...row,
    attachments: parseAttachments(row.attachments),
  }));
}

// Fetch only the newest admin reply per ticket via SQLite ROW_NUMBER() window function.
// 使用 SQLite 窗口函数仅查询每张工单最新 1 条管理员回复，避免拉取全部历史消息正文。
async function getLatestAdminReplies(ticketIds: string[]): Promise<Map<string, string>> {
  const latest = new Map<string, string>();
  if (ticketIds.length === 0) {
    return latest;
  }

  const database = db();
  const ranked = database
    .select({
      ticketId: ticketMessage.ticketId,
      content: ticketMessage.content,
      rn: sql<number>`row_number() over (partition by ${ticketMessage.ticketId} order by ${ticketMessage.createdAt} desc)`.as(
        "rn",
      ),
    })
    .from(ticketMessage)
    .where(
      and(inArray(ticketMessage.ticketId, ticketIds), eq(ticketMessage.role, TICKET_ROLE.ADMIN)),
    )
    .as("ranked");

  const rows = await database
    .select({
      ticketId: ranked.ticketId,
      content: ranked.content,
    })
    .from(ranked)
    .where(eq(ranked.rn, 1));

  for (const row of rows) {
    latest.set(row.ticketId, row.content);
  }
  return latest;
}

// Create ticket and its opening message atomically in one D1 db.batch() call.
// 通过单次 D1 db.batch() 原子创建工单及其首条消息，消除部分写入与多余回查 RTT。
export async function createTicket(params: CreateTicketParams): Promise<Ticket> {
  const ticketId = getUuid();
  const now = new Date();
  const createdTicket: Ticket = {
    id: ticketId,
    userId: params.userId,
    title: params.title,
    status: TICKET_STATUS.OPEN,
    createdAt: now,
    updatedAt: now,
  };

  const database = db();
  await database.batch([
    database.insert(ticket).values(createdTicket),
    database.insert(ticketMessage).values({
      id: getUuid(),
      ticketId,
      userId: params.userId,
      role: TICKET_ROLE.USER,
      content: params.content,
      attachments: JSON.stringify(params.attachments ?? []),
      createdAt: now,
    }),
  ]);

  return createdTicket;
}

// Append a reply message and update ticket status atomically in one D1 db.batch() call.
// 通过单次 D1 db.batch() 原子写入工单回复并更新工单状态与时间戳。
export async function addMessage(params: AddMessageParams): Promise<TicketMessage> {
  const messageId = getUuid();
  const now = new Date();
  const nextStatus = params.role === TICKET_ROLE.ADMIN ? TICKET_STATUS.REPLIED : TICKET_STATUS.OPEN;
  const createdMessage: TicketMessage = {
    id: messageId,
    ticketId: params.ticketId,
    userId: params.userId,
    role: params.role,
    content: params.content,
    attachments: JSON.stringify(params.attachments ?? []),
    createdAt: now,
  };

  const database = db();
  await database.batch([
    database.insert(ticketMessage).values(createdMessage),
    database
      .update(ticket)
      .set({ status: nextStatus, updatedAt: now })
      .where(eq(ticket.id, params.ticketId)),
  ]);

  return createdMessage;
}

export async function updateTicketStatus(
  id: string,
  status: TicketStatus,
): Promise<Ticket | undefined> {
  // Use RETURNING to avoid a second D1 round-trip after updating status.
  // 使用 RETURNING 省去状态更新后的第二次 D1 回查。
  const [updated] = await db()
    .update(ticket)
    .set({ status, updatedAt: new Date() })
    .where(eq(ticket.id, id))
    .returning();
  return updated;
}

export async function listUserTickets(
  params: ListUserTicketsParams,
): Promise<ListUserTicketsResult> {
  const page = Math.max(1, params.page ?? DEFAULT_PAGE);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, params.pageSize ?? DEFAULT_PAGE_SIZE));

  const conditions: SQL[] = [eq(ticket.userId, params.userId)];
  if (params.status) {
    conditions.push(eq(ticket.status, params.status));
  }
  if (params.search) {
    conditions.push(containsLike(ticket.title, params.search));
  }
  const where = and(...conditions);

  const database = db();
  // Run count and page query in parallel to cut one D1 round-trip.
  // 并行执行总数统计与分页列表查询，减少一次 D1 往返延迟。
  const [[totalRow], rows] = await Promise.all([
    database.select({ value: count() }).from(ticket).where(where),
    database
      .select()
      .from(ticket)
      .where(where)
      .orderBy(desc(ticket.updatedAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  const replies = await getLatestAdminReplies(rows.map((row) => row.id));
  const items = rows.map((row) => ({
    ...row,
    latestReply: replies.get(row.id) ?? null,
  }));

  return { items, total: totalRow?.value ?? 0 };
}

export async function listAllTickets(params: ListAllTicketsParams): Promise<ListAllTicketsResult> {
  const page = Math.max(1, params.page ?? DEFAULT_PAGE);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, params.pageSize ?? DEFAULT_PAGE_SIZE));

  const conditions: SQL[] = [];
  if (params.status) {
    conditions.push(eq(ticket.status, params.status));
  }
  if (params.search) {
    const searchCondition = or(
      containsLike(ticket.title, params.search),
      containsLike(user.email, params.search),
      containsLike(user.name, params.search),
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const database = db();
  const [[totalRow], rows] = await Promise.all([
    database
      .select({ value: count() })
      .from(ticket)
      .leftJoin(user, eq(ticket.userId, user.id))
      .where(where),
    database
      .select({
        id: ticket.id,
        userId: ticket.userId,
        title: ticket.title,
        status: ticket.status,
        createdAt: ticket.createdAt,
        updatedAt: ticket.updatedAt,
        userName: user.name,
        userEmail: user.email,
        userAvatar: user.image,
      })
      .from(ticket)
      .leftJoin(user, eq(ticket.userId, user.id))
      .where(where)
      .orderBy(desc(ticket.updatedAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  const replies = await getLatestAdminReplies(rows.map((row) => row.id));
  const items = rows.map((row) => ({
    ...row,
    latestReply: replies.get(row.id) ?? null,
  }));

  return { items, total: totalRow?.value ?? 0 };
}
