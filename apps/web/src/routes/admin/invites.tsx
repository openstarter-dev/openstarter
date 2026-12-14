// Admin invite-code management page: batch generation, copy, and deletion.
// 管理后台邀请码管理页：支持批量生成、一键复制与删除操作。

import { AdminHeader, StatusText } from "@/components/admin/list";
import { DataTable, type DataColumn } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { m } from "@/i18n/messages";
import { Copy, Plus, Trash2 } from "@/lib/icons";
import { preloadQueries } from "@/lib/preload";
import { admin, type AdminInviteCodeRow } from "@/modules/admin/lib/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/invites")({
  loader: preloadQueries(() => [admin.queries.inviteCodes()]),
  component: AdminInvitesPage,
});

const columnHelper = legacyCreateColumnHelper<AdminInviteCodeRow>();

function AdminInvitesPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [count, setCount] = useState("5");
  const [maxUses, setMaxUses] = useState("1");
  const [trialDays, setTrialDays] = useState("15");
  const [note, setNote] = useState("");

  const invitesQuery = useQuery(admin.queries.inviteCodes());

  const createMutation = useMutation({
    ...admin.mutations.createInviteCodes(),
    onSuccess: () => {
      setCreateOpen(false);
      setNote("");
      toast.success(m["admin.invite_codes.create_success"]());
    },
  });

  const deleteMutation = useMutation({
    ...admin.mutations.deleteInviteCode(),
    onSuccess: () => {
      toast.success(m["admin.invite_codes.delete_success"]());
    },
  });

  const items = invitesQuery.data ?? [];

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(m["admin.invite_codes.copied"]());
    } catch {
      toast.error(code);
    }
  };

  const handleCreateSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsedCount = Number.parseInt(count, 10);
    const parsedMaxUses = Number.parseInt(maxUses, 10);
    const parsedTrialDays = Number.parseInt(trialDays, 10);
    if (
      !Number.isFinite(parsedCount) ||
      parsedCount < 1 ||
      parsedCount > 200 ||
      !Number.isFinite(parsedMaxUses) ||
      parsedMaxUses < 1 ||
      !Number.isFinite(parsedTrialDays) ||
      parsedTrialDays < 0
    ) {
      toast.error(m["admin.invite_codes.invalid_input"]());
      return;
    }

    createMutation.mutate({
      count: parsedCount,
      maxUses: parsedMaxUses,
      ...(note.trim() ? { note: note.trim() } : {}),
      trialDays: parsedTrialDays,
    });
  };

  const columns = useMemo<DataColumn<AdminInviteCodeRow>[]>(
    () => [
      columnHelper.accessor("code", {
        header: () => m["admin.invite_codes.code_col"](),
        cell: (info) => (
          <div className="flex items-center gap-2">
            <span className="font-mono font-medium text-xs">{info.getValue()}</span>
            <Button
              aria-label={m["referral_copy"]()}
              onClick={() => void handleCopy(info.getValue())}
              size="icon-xs"
              type="button"
              variant="ghost"
            >
              <Copy aria-hidden="true" />
            </Button>
          </div>
        ),
      }),
      columnHelper.accessor((row) => `${row.usedCount} / ${row.maxUses}`, {
        id: "usage",
        header: () => m["admin.invite_codes.usage_col"](),
        cell: (info) => {
          const row = info.row.original;
          const exhausted = row.usedCount >= row.maxUses;
          return (
            <Badge variant={exhausted ? "outline" : "secondary"}>
              <span className="tabular-nums">{info.getValue()}</span>
            </Badge>
          );
        },
      }),
      columnHelper.accessor("trialDays", {
        header: () => m["admin.invite_codes.trial_days_col"](),
        cell: (info) => <span className="tabular-nums">{info.getValue()}d</span>,
      }),
      columnHelper.accessor((row) => row.note || "—", {
        id: "note",
        header: () => m["admin.invite_codes.note_col"](),
        cell: (info) => <span className="text-muted-foreground">{info.getValue()}</span>,
      }),
      columnHelper.accessor("createdAt", {
        header: () => m["admin.invite_codes.created_col"](),
        cell: (info) => (
          <span className="text-muted-foreground">
            {new Date(info.getValue()).toLocaleDateString()}
          </span>
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: () => m["admin.invite_codes.actions_col"](),
        cell: ({ row }) => (
          <Button
            aria-label={m["admin.invite_codes.delete_confirm"]()}
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(row.original.id)}
            size="icon-xs"
            type="button"
            variant="ghost"
          >
            <Trash2 aria-hidden="true" className="text-destructive" />
          </Button>
        ),
      }),
    ],
    [deleteMutation],
  );

  return (
    <div>
      <AdminHeader
        action={
          <Button onClick={() => setCreateOpen(true)} size="sm" type="button">
            <Plus aria-hidden="true" />
            <span>{m["admin.invite_codes.create_button"]()}</span>
          </Button>
        }
        description={m["admin.invite_codes.description"]()}
        title={m["admin.invite_codes.title"]()}
      />

      <StatusText
        empty={items.length === 0}
        emptyLabel={m["admin.invite_codes.empty"]()}
        error={invitesQuery.error as Error | null}
        loading={invitesQuery.isPending}
      />

      {items.length > 0 ? (
        <DataTable<AdminInviteCodeRow>
          columns={columns}
          data={items}
          getRowId={(row) => row.id}
          tableKey="admin.invites"
        />
      ) : null}

      <Dialog onOpenChange={setCreateOpen} open={createOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{m["admin.invite_codes.create_title"]()}</DialogTitle>
            <DialogDescription>{m["admin.invite_codes.create_description"]()}</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleCreateSubmit}>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="invite-count">{m["admin.invite_codes.count_label"]()}</Label>
                <Input
                  id="invite-count"
                  max={200}
                  min={1}
                  onChange={(e) => setCount(e.target.value)}
                  required
                  type="number"
                  value={count}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invite-max-uses">{m["admin.invite_codes.max_uses_label"]()}</Label>
                <Input
                  id="invite-max-uses"
                  min={1}
                  onChange={(e) => setMaxUses(e.target.value)}
                  required
                  type="number"
                  value={maxUses}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invite-trial">{m["admin.invite_codes.trial_days_label"]()}</Label>
                <Input
                  id="invite-trial"
                  min={0}
                  onChange={(e) => setTrialDays(e.target.value)}
                  required
                  type="number"
                  value={trialDays}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-note">{m["admin.invite_codes.note_label"]()}</Label>
              <Input
                id="invite-note"
                onChange={(e) => setNote(e.target.value)}
                placeholder={m["admin.invite_codes.note_placeholder"]()}
                value={note}
              />
            </div>
            <DialogFooter>
              <Button onClick={() => setCreateOpen(false)} type="button" variant="outline">
                {m["admin.invite_codes.cancel"]()}
              </Button>
              <Button disabled={createMutation.isPending} type="submit">
                {createMutation.isPending
                  ? m["admin.invite_codes.creating"]()
                  : m["admin.invite_codes.create_submit"]()}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
