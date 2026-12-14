// Admin support ticket management page: status filter, message thread, reply, and close/reopen.
// 管理后台客服工单管理页：支持状态筛选、查看完整消息流、管理员回复与关闭/重开工单。

import { DataTable, type DataColumn } from "@/components/admin/data-table";
import { AdminHeader, Pagination, StatusText } from "@/components/admin/list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { m } from "@/i18n/messages";
import {
  countTotalPages,
  LIST_PAGE_SIZE,
  type ListSearch,
  listSearchParams,
} from "@/lib/list-search";
import { preloadQueries } from "@/lib/preload";
import { admin, type AdminTicketRow } from "@/modules/admin/lib/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/tickets")({
  validateSearch: listSearchParams,
  loaderDeps: ({ search }) => search,
  loader: preloadQueries((deps: ListSearch) => [admin.queries.tickets(deps.page)]),
  component: AdminTicketsPage,
});

const columnHelper = legacyCreateColumnHelper<AdminTicketRow>();

const STATUS_TABS = [
  { value: "all", label: () => m["admin.tickets.tab_all"]() },
  { value: "open", label: () => m["admin.tickets.tab_open"]() },
  { value: "replied", label: () => m["admin.tickets.tab_replied"]() },
  { value: "closed", label: () => m["admin.tickets.tab_closed"]() },
] as const;

type TicketFilterStatus = (typeof STATUS_TABS)[number]["value"];

function statusVariant(status: string): "default" | "secondary" | "outline" {
  if (status === "open") return "default";
  if (status === "replied") return "secondary";
  return "outline";
}

function formatTicketStatus(status: string): string {
  if (status === "open") return m["admin.tickets.status_open"]();
  if (status === "replied") return m["admin.tickets.status_replied"]();
  if (status === "closed") return m["admin.tickets.status_closed"]();
  return status;
}

function AdminTicketsPage() {
  const { page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [statusFilter, setStatusFilter] = useState<TicketFilterStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");

  const ticketsQuery = useQuery(admin.queries.tickets(page, statusFilter));
  const detailQuery = useQuery({
    ...admin.queries.ticketDetail(selectedId),
    enabled: selectedId !== null,
  });

  const replyMutation = useMutation({
    ...admin.mutations.replyTicket(),
    onSuccess: () => {
      setReplyContent("");
      toast.success(m["admin.tickets.reply_success"]());
    },
  });

  const statusMutation = useMutation({
    ...admin.mutations.updateTicketStatus(),
    onSuccess: () => {
      toast.success(m["admin.tickets.status_updated"]());
    },
  });

  const items = ticketsQuery.data?.items ?? [];
  const total = ticketsQuery.data?.total ?? 0;
  const totalPages = countTotalPages(total, LIST_PAGE_SIZE);
  const detail = detailQuery.data;

  const handleFilterChange = (nextStatus: TicketFilterStatus) => {
    setStatusFilter(nextStatus);
    if (page !== 1) {
      void navigate({ search: { page: 1 }, replace: true });
    }
  };

  const handleReplySubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedId || !replyContent.trim()) return;
    replyMutation.mutate({ content: replyContent.trim(), id: selectedId });
  };

  const columns = useMemo<DataColumn<AdminTicketRow>[]>(
    () => [
      columnHelper.accessor("title", {
        header: () => m["admin.tickets.title_col"](),
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
      }),
      columnHelper.accessor((row) => row.userEmail ?? row.userName ?? row.userId, {
        id: "user",
        header: () => m["admin.tickets.user_col"](),
        cell: (info) => <span className="text-muted-foreground">{info.getValue()}</span>,
      }),
      columnHelper.accessor("status", {
        header: () => m["admin.tickets.status_col"](),
        cell: (info) => (
          <Badge variant={statusVariant(info.getValue())}>
            {formatTicketStatus(info.getValue())}
          </Badge>
        ),
      }),
      columnHelper.accessor((row) => row.latestReply ?? "—", {
        id: "latestReply",
        header: () => m["admin.tickets.latest_reply_col"](),
        cell: (info) => (
          <span className="block max-w-xs truncate text-muted-foreground text-xs">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("updatedAt", {
        header: () => m["admin.tickets.updated_col"](),
        cell: (info) => (
          <span className="text-muted-foreground">
            {new Date(info.getValue()).toLocaleDateString()}
          </span>
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: () => m["admin.tickets.actions_col"](),
        cell: ({ row }) => (
          <Button
            onClick={() => setSelectedId(row.original.id)}
            size="xs"
            type="button"
            variant="outline"
          >
            {m["admin.tickets.reply_submit"]()}
          </Button>
        ),
      }),
    ],
    [],
  );

  return (
    <div>
      <AdminHeader
        description={m["admin.tickets.description"]()}
        title={m["admin.tickets.title"]()}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <Button
            key={tab.value}
            onClick={() => handleFilterChange(tab.value)}
            size="sm"
            type="button"
            variant={statusFilter === tab.value ? "default" : "outline"}
          >
            {tab.label()}
          </Button>
        ))}
      </div>

      <StatusText
        empty={items.length === 0}
        emptyLabel={m["admin.tickets.empty"]()}
        error={ticketsQuery.error as Error | null}
        loading={ticketsQuery.isPending}
      />

      {items.length > 0 ? (
        <DataTable<AdminTicketRow>
          columns={columns}
          data={items}
          getRowId={(row) => row.id}
          tableKey="admin.tickets"
        />
      ) : null}

      <Pagination page={page} to="/admin/tickets" totalPages={totalPages} />

      <Dialog
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
            setReplyContent("");
          }
        }}
        open={selectedId !== null}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between gap-3 pr-6">
              <DialogTitle>{detail?.ticket.title ?? m["admin.tickets.title"]()}</DialogTitle>
              {detail?.ticket ? (
                <Badge variant={statusVariant(detail.ticket.status)}>
                  {formatTicketStatus(detail.ticket.status)}
                </Badge>
              ) : null}
            </div>
          </DialogHeader>

          {detailQuery.isPending ? (
            <p className="text-muted-foreground text-sm">{m["admin.loading"]()}</p>
          ) : null}

          {detail ? (
            <div className="space-y-4">
              <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-lg border p-3">
                {detail.messages.map((msg) => (
                  <div
                    className={
                      msg.role === "admin"
                        ? "rounded-md bg-muted/60 p-3 text-sm"
                        : "rounded-md border p-3 text-sm"
                    }
                    key={msg.id}
                  >
                    <div className="mb-1 flex items-center justify-between text-muted-foreground text-xs">
                      <span className="font-medium text-foreground">
                        {msg.role === "admin"
                          ? m["admin.tickets.admin"]()
                          : (msg.userName ?? msg.userId)}
                      </span>
                      <span>{new Date(msg.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  </div>
                ))}
              </div>

              <form className="space-y-3" onSubmit={handleReplySubmit}>
                <Textarea
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder={m["admin.tickets.reply_placeholder"]()}
                  rows={3}
                  value={replyContent}
                />
                <DialogFooter className="flex-row justify-between sm:justify-between">
                  <Button
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({
                        id: detail.ticket.id,
                        status: detail.ticket.status === "closed" ? "open" : "closed",
                      })
                    }
                    type="button"
                    variant="outline"
                  >
                    {detail.ticket.status === "closed"
                      ? m["admin.tickets.reopen_ticket"]()
                      : m["admin.tickets.close_ticket"]()}
                  </Button>
                  <Button disabled={replyMutation.isPending || !replyContent.trim()} type="submit">
                    {replyMutation.isPending
                      ? m["admin.tickets.replying"]()
                      : m["admin.tickets.reply_submit"]()}
                  </Button>
                </DialogFooter>
              </form>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
