// Admin console React Query & Mutation factories wired via Hono RPC.
// 管理后台 React Query 与 Mutation 工厂，统一通过 Hono RPC 与后端对齐类型。

import type { InferResponseType } from "@/api/client";
import { keepPreviousData, mutationOptions, queryOptions } from "@tanstack/react-query";

import { client, unwrapMutation, unwrapQuery, withAbort } from "@/lib/api";
import { LIST_PAGE_SIZE } from "@/lib/list-search";

const PAGE_SIZE = LIST_PAGE_SIZE;

export const adminKeys = {
  all: ["admin"] as const,
  credits: (page: number) => ["admin", "credits", page] as const,
  inviteCodes: () => ["admin", "invite-codes"] as const,
  metrics: () => ["admin", "metrics"] as const,
  orders: (page: number) => ["admin", "orders", page] as const,
  posts: (page: number, status?: string) => ["admin", "posts", page, status ?? "all"] as const,
  referralCommissions: (page: number, status?: string) =>
    ["admin", "referral", "commissions", page, status ?? "all"] as const,
  referralConfig: () => ["admin", "referral", "config"] as const,
  referralRelations: (page: number) => ["admin", "referral", "relations", page] as const,
  subscriptions: (page: number) => ["admin", "subscriptions", page] as const,
  ticketDetail: (id: string | null) => ["admin", "tickets", "detail", id] as const,
  tickets: (page: number, status?: string) => ["admin", "tickets", page, status ?? "all"] as const,
  users: (page: number, search: string) => ["admin", "users", page, search] as const,
} as const;

const getCredits = client.api.admin.credits.$get;
const getInviteCodes = client.api.admin["invite-codes"].$get;
const createInviteCodes = client.api.admin["invite-codes"].$post;
const getMetrics = client.api.admin.analytics.metrics.$get;
const getOrders = client.api.admin.orders.$get;
const getPosts = client.api.posts.$get;
const createPost = client.api.posts.$post;
const updatePost = client.api.posts[":id"].$put;
const getReferralConfig = client.api.admin.referral.config.$get;
const getReferralCommissions = client.api.admin.referral.commissions.$get;
const getReferralRelations = client.api.admin.referral.relations.$get;
const settleCommission = client.api.admin.referral.commissions[":id"].settle.$post;
const getSubscriptions = client.api.admin.subscriptions.$get;
const getTicketDetail = client.api.admin.tickets[":id"].$get;
const getTickets = client.api.admin.tickets.$get;
const replyTicket = client.api.admin.tickets[":id"].messages.$post;
const updateTicketStatus = client.api.admin.tickets[":id"].status.$patch;
const getUsers = client.api.admin.users.$get;

type CreditListData = NonNullable<InferResponseType<typeof getCredits, 200>["data"]>;
type InviteCodeListData = NonNullable<InferResponseType<typeof getInviteCodes, 200>["data"]>;
type InviteCodeCreatedData = NonNullable<InferResponseType<typeof createInviteCodes, 200>["data"]>;
type MetricsData = NonNullable<InferResponseType<typeof getMetrics, 200>["data"]>;
type OrderListData = NonNullable<InferResponseType<typeof getOrders, 200>["data"]>;
type PostListData = NonNullable<InferResponseType<typeof getPosts, 200>["data"]>;
type PostItemData = NonNullable<InferResponseType<typeof createPost, 200>["data"]>;
type ReferralConfigData = NonNullable<InferResponseType<typeof getReferralConfig, 200>["data"]>;
type ReferralCommissionListData = NonNullable<
  InferResponseType<typeof getReferralCommissions, 200>["data"]
>;
type ReferralRelationListData = NonNullable<
  InferResponseType<typeof getReferralRelations, 200>["data"]
>;
type SettleCommissionData = NonNullable<InferResponseType<typeof settleCommission, 200>["data"]>;
type SubscriptionListData = NonNullable<InferResponseType<typeof getSubscriptions, 200>["data"]>;
type TicketDetailData = NonNullable<InferResponseType<typeof getTicketDetail, 200>["data"]>;
type TicketListData = NonNullable<InferResponseType<typeof getTickets, 200>["data"]>;
type TicketReplyData = NonNullable<InferResponseType<typeof replyTicket, 200>["data"]>;
type TicketStatusData = NonNullable<InferResponseType<typeof updateTicketStatus, 200>["data"]>;
type UserListData = NonNullable<InferResponseType<typeof getUsers, 200>["data"]>;

export type AdminCreditRow = CreditListData["items"][number];
export type AdminInviteCodeRow = InviteCodeListData[number];
export type AdminOrderRow = OrderListData["items"][number];
export type AdminPostRow = PostListData["items"][number];
export type AdminCommissionRow = ReferralCommissionListData["items"][number];
export type AdminReferralRelationRow = ReferralRelationListData["items"][number];
export type AdminSubscriptionRow = SubscriptionListData["items"][number];
export type AdminTicketDetail = TicketDetailData;
export type AdminTicketRow = TicketListData["items"][number];
export type AdminUserRow = UserListData["items"][number];

const queries = {
  credits: (page: number) =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getCredits(
          { query: { page: String(page), pageSize: String(PAGE_SIZE) } },
          withAbort(signal),
        );
        return unwrapQuery<CreditListData>(res, "Failed to load credits");
      },
      queryKey: adminKeys.credits(page),
      placeholderData: keepPreviousData,
    }),
  inviteCodes: () =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getInviteCodes(undefined, withAbort(signal));
        return unwrapQuery<InviteCodeListData>(res, "Failed to load invite codes");
      },
      queryKey: adminKeys.inviteCodes(),
    }),
  metrics: () =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getMetrics(undefined, withAbort(signal));
        return unwrapQuery<MetricsData>(res, "Failed to load metrics");
      },
      queryKey: adminKeys.metrics(),
    }),
  orders: (page: number) =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getOrders(
          { query: { page: String(page), pageSize: String(PAGE_SIZE) } },
          withAbort(signal),
        );
        return unwrapQuery<OrderListData>(res, "Failed to load orders");
      },
      queryKey: adminKeys.orders(page),
      placeholderData: keepPreviousData,
    }),
  posts: (page: number, status?: string) =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getPosts(
          {
            query: {
              page: String(page),
              pageSize: String(PAGE_SIZE),
              ...(status && status !== "all"
                ? { status: status as "published" | "pending" | "draft" | "archived" }
                : {}),
            },
          },
          withAbort(signal),
        );
        return unwrapQuery<PostListData>(res, "Failed to load posts");
      },
      queryKey: adminKeys.posts(page, status),
      placeholderData: keepPreviousData,
    }),
  referralCommissions: (page: number, status?: string) =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getReferralCommissions(
          {
            query: {
              page: String(page),
              pageSize: String(PAGE_SIZE),
              ...(status && status !== "all" ? { status } : {}),
            },
          },
          withAbort(signal),
        );
        return unwrapQuery<ReferralCommissionListData>(res, "Failed to load commissions");
      },
      queryKey: adminKeys.referralCommissions(page, status),
      placeholderData: keepPreviousData,
    }),
  referralConfig: () =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getReferralConfig(undefined, withAbort(signal));
        return unwrapQuery<ReferralConfigData>(res, "Failed to load referral config");
      },
      queryKey: adminKeys.referralConfig(),
    }),
  referralRelations: (page: number) =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getReferralRelations(
          { query: { page: String(page), pageSize: String(PAGE_SIZE) } },
          withAbort(signal),
        );
        return unwrapQuery<ReferralRelationListData>(res, "Failed to load referral relations");
      },
      queryKey: adminKeys.referralRelations(page),
      placeholderData: keepPreviousData,
    }),
  subscriptions: (page: number) =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getSubscriptions(
          { query: { page: String(page), pageSize: String(PAGE_SIZE) } },
          withAbort(signal),
        );
        return unwrapQuery<SubscriptionListData>(res, "Failed to load subscriptions");
      },
      queryKey: adminKeys.subscriptions(page),
      placeholderData: keepPreviousData,
    }),
  ticketDetail: (id: string | null) =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getTicketDetail({ param: { id: id ?? "" } }, withAbort(signal));
        return unwrapQuery<TicketDetailData>(res, "Failed to load ticket detail");
      },
      queryKey: adminKeys.ticketDetail(id),
    }),
  tickets: (page: number, status?: string) =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getTickets(
          {
            query: {
              page: String(page),
              pageSize: String(PAGE_SIZE),
              ...(status && status !== "all"
                ? { status: status as "open" | "replied" | "closed" }
                : {}),
            },
          },
          withAbort(signal),
        );
        return unwrapQuery<TicketListData>(res, "Failed to load tickets");
      },
      queryKey: adminKeys.tickets(page, status),
      placeholderData: keepPreviousData,
    }),
  users: (page: number, search: string) =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getUsers(
          {
            query: {
              page: String(page),
              pageSize: String(PAGE_SIZE),
              ...(search ? { search } : {}),
            },
          },
          withAbort(signal),
        );
        return unwrapQuery<UserListData>(res, "Failed to load users");
      },
      queryKey: adminKeys.users(page, search),
      placeholderData: keepPreviousData,
    }),
};

const mutations = {
  createInviteCodes: () =>
    mutationOptions({
      meta: { invalidates: [adminKeys.inviteCodes()] },
      mutationFn: async (input: {
        count: number;
        maxUses?: number;
        note?: string;
        trialDays?: number;
      }) => {
        const res = await createInviteCodes({ json: input });
        return unwrapMutation<InviteCodeCreatedData>(res, "Failed to create invite codes");
      },
    }),
  createPost: () =>
    mutationOptions({
      meta: { invalidates: [["admin", "posts"]] },
      mutationFn: async (input: {
        authorName?: string;
        categories?: string;
        content?: string;
        description?: string;
        slug: string;
        status?: "published" | "pending" | "draft" | "archived";
        title: string;
      }) => {
        const res = await createPost({ json: input });
        return unwrapMutation<PostItemData>(res, "Failed to create post");
      },
    }),
  deleteInviteCode: () =>
    mutationOptions({
      meta: { invalidates: [adminKeys.inviteCodes()] },
      mutationFn: async (id: string) => {
        const res = await client.api.admin["invite-codes"][":id"].$delete({ param: { id } });
        await unwrapMutation<unknown>(res, "Failed to delete invite code");
      },
    }),
  deletePost: () =>
    mutationOptions({
      meta: { invalidates: [["admin", "posts"]] },
      mutationFn: async (id: string) => {
        const res = await client.api.posts[":id"].$delete({ param: { id } });
        await unwrapMutation<unknown>(res, "Failed to delete post");
      },
    }),
  replyTicket: () =>
    mutationOptions({
      meta: {
        invalidates: (vars: { id: string }) => [
          ["admin", "tickets"],
          adminKeys.ticketDetail(vars.id),
        ],
      },
      mutationFn: async (input: { id: string; content: string }) => {
        const res = await replyTicket({
          json: { content: input.content },
          param: { id: input.id },
        });
        return unwrapMutation<TicketReplyData>(res, "Failed to reply ticket");
      },
    }),
  settleCommission: () =>
    mutationOptions({
      meta: { invalidates: [["admin", "referral", "commissions"]] },
      mutationFn: async (id: string) => {
        const res = await settleCommission({ param: { id } });
        return unwrapMutation<SettleCommissionData>(res, "Failed to settle commission");
      },
    }),
  updatePost: () =>
    mutationOptions({
      meta: { invalidates: [["admin", "posts"]] },
      mutationFn: async (input: {
        id: string;
        authorName?: string | null;
        categories?: string | null;
        content?: string | null;
        description?: string | null;
        slug?: string;
        status?: "published" | "pending" | "draft" | "archived";
        title?: string;
      }) => {
        const { id, ...body } = input;
        const res = await updatePost({ json: body, param: { id } });
        return unwrapMutation<PostItemData>(res, "Failed to update post");
      },
    }),
  updateTicketStatus: () =>
    mutationOptions({
      meta: {
        invalidates: (vars: { id: string }) => [
          ["admin", "tickets"],
          adminKeys.ticketDetail(vars.id),
        ],
      },
      mutationFn: async (input: { id: string; status: "open" | "replied" | "closed" }) => {
        const res = await updateTicketStatus({
          json: { status: input.status },
          param: { id: input.id },
        });
        return unwrapMutation<TicketStatusData>(res, "Failed to update ticket status");
      },
    }),
  voidCommission: () =>
    mutationOptions({
      meta: { invalidates: [["admin", "referral", "commissions"]] },
      mutationFn: async (id: string) => {
        const res = await client.api.admin.referral.commissions[":id"].void.$post({
          param: { id },
        });
        await unwrapMutation<unknown>(res, "Failed to void commission");
      },
    }),
};

export const admin = { mutations, queries } as const;
