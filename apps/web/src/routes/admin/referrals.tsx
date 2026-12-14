// Admin referral and commission management page: config summary, settle/void actions, and relations.
// 管理后台推广返佣管理页：展示返佣规则配置，支持结算/作废待处理佣金与查看邀请关系列表。

import { DataTable, type DataColumn } from "@/components/admin/data-table";
import { AdminHeader, Pagination, StatusText } from "@/components/admin/list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { m } from "@/i18n/messages";
import {
  countTotalPages,
  LIST_PAGE_SIZE,
  type ListSearch,
  listSearchParams,
} from "@/lib/list-search";
import { preloadQueries } from "@/lib/preload";
import {
  admin,
  type AdminCommissionRow,
  type AdminReferralRelationRow,
} from "@/modules/admin/lib/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/referrals")({
  validateSearch: listSearchParams,
  loaderDeps: ({ search }) => search,
  loader: preloadQueries((deps: ListSearch) => [
    admin.queries.referralConfig(),
    admin.queries.referralCommissions(deps.page),
    admin.queries.referralRelations(deps.page),
  ]),
  component: AdminReferralsPage,
});

const commissionColumnHelper = legacyCreateColumnHelper<AdminCommissionRow>();
const relationColumnHelper = legacyCreateColumnHelper<AdminReferralRelationRow>();

const COMMISSION_STATUS_TABS = [
  { value: "all", label: () => m["admin.tickets.tab_all"]() },
  { value: "pending", label: () => m["referral_status_pending"]() },
  { value: "settled", label: () => m["referral_status_settled"]() },
  { value: "void", label: () => m["referral_status_void"]() },
] as const;

type CommissionFilter = (typeof COMMISSION_STATUS_TABS)[number]["value"];

function formatCommissionStatus(status: string): string {
  if (status === "pending") return m["referral_status_pending"]();
  if (status === "settled") return m["referral_status_settled"]();
  if (status === "void") return m["referral_status_void"]();
  return status;
}

function AdminReferralsPage() {
  const { page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [statusFilter, setStatusFilter] = useState<CommissionFilter>("all");

  const configQuery = useQuery(admin.queries.referralConfig());
  const commissionsQuery = useQuery(admin.queries.referralCommissions(page, statusFilter));
  const relationsQuery = useQuery(admin.queries.referralRelations(page));

  const settleMutation = useMutation({
    ...admin.mutations.settleCommission(),
    onSuccess: () => {
      toast.success(m["referral_status_settled"]());
    },
  });

  const voidMutation = useMutation({
    ...admin.mutations.voidCommission(),
    onSuccess: () => {
      toast.success(m["referral_status_void"]());
    },
  });

  const config = configQuery.data;
  const commissions = commissionsQuery.data?.items ?? [];
  const commissionsTotal = commissionsQuery.data?.total ?? 0;
  const relations = relationsQuery.data?.items ?? [];
  const relationsTotal = relationsQuery.data?.total ?? 0;

  const handleStatusChange = (nextStatus: CommissionFilter) => {
    setStatusFilter(nextStatus);
    if (page !== 1) {
      void navigate({ search: { page: 1 }, replace: true });
    }
  };

  const commissionColumns = useMemo<DataColumn<AdminCommissionRow>[]>(
    () => [
      commissionColumnHelper.accessor("orderNo", {
        header: () => m["admin.orders.order_col"](),
        cell: (info) => (
          <span className="font-mono text-muted-foreground text-xs">{info.getValue()}</span>
        ),
      }),
      commissionColumnHelper.accessor("referrerId", {
        header: () => m["admin.credits.user"](),
        cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span>,
      }),
      commissionColumnHelper.accessor("commissionCredits", {
        header: () => m["admin.credits.amount"](),
        cell: (info) => <span className="font-medium tabular-nums">{info.getValue()}</span>,
      }),
      commissionColumnHelper.accessor("rate", {
        header: () => "Rate",
        cell: (info) => <span className="tabular-nums">{(info.getValue() / 100).toFixed(1)}%</span>,
      }),
      commissionColumnHelper.accessor("status", {
        header: () => m["admin.orders.status_col"](),
        cell: (info) => (
          <Badge variant={info.getValue() === "settled" ? "secondary" : "outline"}>
            {formatCommissionStatus(info.getValue())}
          </Badge>
        ),
      }),
      commissionColumnHelper.accessor("createdAt", {
        header: () => m["admin.orders.created_col"](),
        cell: (info) => (
          <span className="text-muted-foreground">
            {new Date(info.getValue()).toLocaleDateString()}
          </span>
        ),
      }),
      commissionColumnHelper.display({
        id: "actions",
        header: () => m["admin.tickets.actions_col"](),
        cell: ({ row }) => {
          if (row.original.status !== "pending") {
            return <span className="text-muted-foreground text-xs">—</span>;
          }
          const busy = settleMutation.isPending || voidMutation.isPending;
          return (
            <div className="flex items-center gap-1.5">
              <Button
                disabled={busy}
                onClick={() => settleMutation.mutate(row.original.id)}
                size="xs"
                type="button"
              >
                {m["referral_status_settled"]()}
              </Button>
              <Button
                disabled={busy}
                onClick={() => voidMutation.mutate(row.original.id)}
                size="xs"
                type="button"
                variant="outline"
              >
                {m["referral_status_void"]()}
              </Button>
            </div>
          );
        },
      }),
    ],
    [settleMutation, voidMutation],
  );

  const relationColumns = useMemo<DataColumn<AdminReferralRelationRow>[]>(
    () => [
      relationColumnHelper.accessor("code", {
        header: () => m["admin.invite_codes.code_col"](),
        cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span>,
      }),
      relationColumnHelper.accessor("referrerId", {
        header: () => "Referrer",
        cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span>,
      }),
      relationColumnHelper.accessor("referredUserId", {
        header: () => "Referred User",
        cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span>,
      }),
      relationColumnHelper.accessor("createdAt", {
        header: () => m["admin.orders.created_col"](),
        cell: (info) => (
          <span className="text-muted-foreground">
            {new Date(info.getValue()).toLocaleDateString()}
          </span>
        ),
      }),
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <AdminHeader
        description={m["referral_commissions_title"]()}
        title={m["common.nav.referral"]()}
      />

      {config ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Referral Program</CardDescription>
              <CardTitle className="text-xl">
                {config.enabled ? m["common.verified"]() : m["common.unverified"]()}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Default Rate</CardDescription>
              <CardTitle className="text-xl tabular-nums">
                {(config.defaultRate / 100).toFixed(1)}%
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Min Settle Credits</CardDescription>
              <CardTitle className="text-xl tabular-nums">{config.minSettleCredits}</CardTitle>
            </CardHeader>
          </Card>
        </div>
      ) : null}

      <Tabs defaultValue="commissions">
        <TabsList>
          <TabsTrigger value="commissions">{m["referral_commissions_title"]()}</TabsTrigger>
          <TabsTrigger value="relations">{m["referral_relations_title"]()}</TabsTrigger>
        </TabsList>

        <TabsContent className="mt-4" value="commissions">
          <div className="mb-4 flex flex-wrap gap-2">
            {COMMISSION_STATUS_TABS.map((tab) => (
              <Button
                key={tab.value}
                onClick={() => handleStatusChange(tab.value)}
                size="sm"
                type="button"
                variant={statusFilter === tab.value ? "default" : "outline"}
              >
                {tab.label()}
              </Button>
            ))}
          </div>

          <StatusText
            empty={commissions.length === 0}
            error={commissionsQuery.error as Error | null}
            loading={commissionsQuery.isPending}
          />

          {commissions.length > 0 ? (
            <DataTable<AdminCommissionRow>
              columns={commissionColumns}
              data={commissions}
              getRowId={(row) => row.id}
              tableKey="admin.referrals.commissions"
            />
          ) : null}

          <Pagination
            page={page}
            to="/admin/referrals"
            totalPages={countTotalPages(commissionsTotal, LIST_PAGE_SIZE)}
          />
        </TabsContent>

        <TabsContent className="mt-4" value="relations">
          <StatusText
            empty={relations.length === 0}
            error={relationsQuery.error as Error | null}
            loading={relationsQuery.isPending}
          />

          {relations.length > 0 ? (
            <DataTable<AdminReferralRelationRow>
              columns={relationColumns}
              data={relations}
              getRowId={(row) => row.id}
              tableKey="admin.referrals.relations"
            />
          ) : null}

          <Pagination
            page={page}
            to="/admin/referrals"
            totalPages={countTotalPages(relationsTotal, LIST_PAGE_SIZE)}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
