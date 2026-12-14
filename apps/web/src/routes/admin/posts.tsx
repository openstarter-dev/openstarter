// Admin CMS posts management page: filter, create, edit, and delete blog articles.
// 管理后台文章管理页：支持状态筛选、新建、编辑与删除博客文章。

import { DataTable, type DataColumn } from "@/components/admin/data-table";
import { AdminHeader, Pagination, StatusText } from "@/components/admin/list";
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
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { m } from "@/i18n/messages";
import { Pencil, Plus, Trash2 } from "@/lib/icons";
import {
  countTotalPages,
  LIST_PAGE_SIZE,
  type ListSearch,
  listSearchParams,
} from "@/lib/list-search";
import { preloadQueries } from "@/lib/preload";
import { admin, type AdminPostRow } from "@/modules/admin/lib/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/posts")({
  validateSearch: listSearchParams,
  loaderDeps: ({ search }) => search,
  loader: preloadQueries((deps: ListSearch) => [admin.queries.posts(deps.page)]),
  component: AdminPostsPage,
});

const columnHelper = legacyCreateColumnHelper<AdminPostRow>();

const STATUS_TABS = [
  { value: "all", label: () => m["admin.posts.tab_all"]() },
  { value: "published", label: () => m["admin.posts.tab_published"]() },
  { value: "draft", label: () => m["admin.posts.tab_draft"]() },
] as const;

type PostFilterStatus = (typeof STATUS_TABS)[number]["value"];
type PostEditorStatus = "draft" | "published";

interface PostFormState {
  authorName: string;
  categories: string;
  content: string;
  description: string;
  slug: string;
  status: PostEditorStatus;
  title: string;
}

const EMPTY_FORM: PostFormState = {
  authorName: "",
  categories: "",
  content: "",
  description: "",
  slug: "",
  status: "draft",
  title: "",
};

function AdminPostsPage() {
  const { page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [statusFilter, setStatusFilter] = useState<PostFilterStatus>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PostFormState>(EMPTY_FORM);

  const postsQuery = useQuery(admin.queries.posts(page, statusFilter));

  const createMutation = useMutation({
    ...admin.mutations.createPost(),
    onSuccess: () => {
      setDialogOpen(false);
      toast.success(m["admin.posts.created"]());
    },
  });

  const updateMutation = useMutation({
    ...admin.mutations.updatePost(),
    onSuccess: () => {
      setDialogOpen(false);
      toast.success(m["admin.posts.updated"]());
    },
  });

  const deleteMutation = useMutation({
    ...admin.mutations.deletePost(),
    onSuccess: () => {
      toast.success(m["admin.posts.deleted"]());
    },
  });

  const items = postsQuery.data?.items ?? [];
  const total = postsQuery.data?.total ?? 0;
  const totalPages = countTotalPages(total, LIST_PAGE_SIZE);

  const handleFilterChange = (nextStatus: PostFilterStatus) => {
    setStatusFilter(nextStatus);
    if (page !== 1) {
      void navigate({ search: { page: 1 }, replace: true });
    }
  };

  const openCreateDialog = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEditDialog = (row: AdminPostRow) => {
    setEditingId(row.id);
    setForm({
      authorName: row.authorName ?? "",
      categories: row.categories ?? "",
      content: row.content ?? "",
      description: row.description ?? "",
      slug: row.slug,
      status: row.status === "published" ? "published" : "draft",
      title: row.title ?? "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const slug = form.slug.trim();
    const title = form.title.trim();
    if (!(slug && title)) return;

    if (editingId) {
      updateMutation.mutate({
        authorName: form.authorName.trim() || null,
        categories: form.categories.trim() || null,
        content: form.content || null,
        description: form.description.trim() || null,
        id: editingId,
        slug,
        status: form.status,
        title,
      });
      return;
    }

    createMutation.mutate({
      ...(form.authorName.trim() ? { authorName: form.authorName.trim() } : {}),
      ...(form.categories.trim() ? { categories: form.categories.trim() } : {}),
      ...(form.content ? { content: form.content } : {}),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      slug,
      status: form.status,
      title,
    });
  };

  const columns = useMemo<DataColumn<AdminPostRow>[]>(
    () => [
      columnHelper.accessor((row) => row.title ?? "—", {
        id: "title",
        header: () => m["admin.posts.title_col"](),
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
      }),
      columnHelper.accessor("slug", {
        header: () => m["admin.posts.slug_col"](),
        cell: (info) => (
          <span className="font-mono text-muted-foreground text-xs">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor((row) => row.authorName ?? "—", {
        id: "authorName",
        header: () => m["admin.posts.author_col"](),
        cell: (info) => <span className="text-muted-foreground">{info.getValue()}</span>,
      }),
      columnHelper.accessor("status", {
        header: () => m["admin.posts.status_col"](),
        cell: (info) => (
          <Badge variant={info.getValue() === "published" ? "secondary" : "outline"}>
            {info.getValue()}
          </Badge>
        ),
      }),
      columnHelper.accessor("createdAt", {
        header: () => m["admin.posts.created_at"](),
        cell: (info) => (
          <span className="text-muted-foreground">
            {new Date(info.getValue()).toLocaleDateString()}
          </span>
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: () => m["admin.posts.actions_col"](),
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button
              aria-label={m["admin.posts.edit_title"]()}
              onClick={() => openEditDialog(row.original)}
              size="icon-xs"
              type="button"
              variant="ghost"
            >
              <Pencil aria-hidden="true" />
            </Button>
            <Button
              aria-label={m["admin.posts.confirm_delete"]()}
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate(row.original.id)}
              size="icon-xs"
              type="button"
              variant="ghost"
            >
              <Trash2 aria-hidden="true" className="text-destructive" />
            </Button>
          </div>
        ),
      }),
    ],
    [deleteMutation],
  );

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div>
      <AdminHeader
        action={
          <Button onClick={openCreateDialog} size="sm" type="button">
            <Plus aria-hidden="true" />
            <span>{m["admin.posts.create"]()}</span>
          </Button>
        }
        description={m["admin.posts.description"]()}
        title={m["admin.posts.title"]()}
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
        emptyLabel={m["admin.posts.no_data"]()}
        error={postsQuery.error as Error | null}
        loading={postsQuery.isPending}
      />

      {items.length > 0 ? (
        <DataTable<AdminPostRow>
          columns={columns}
          data={items}
          getRowId={(row) => row.id}
          tableKey="admin.posts"
        />
      ) : null}

      <Pagination page={page} to="/admin/posts" totalPages={totalPages} />

      <Dialog onOpenChange={setDialogOpen} open={dialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingId ? m["admin.posts.edit_title"]() : m["admin.posts.create_title"]()}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? m["admin.posts.edit_description"]()
                : m["admin.posts.create_description"]()}
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="post-title">{m["admin.posts.title_field"]()}</Label>
                <Input
                  id="post-title"
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder={m["admin.posts.title_placeholder"]()}
                  required
                  value={form.title}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="post-slug">{m["admin.posts.slug_field"]()}</Label>
                <Input
                  id="post-slug"
                  onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                  placeholder={m["admin.posts.slug_placeholder"]()}
                  required
                  value={form.slug}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="post-author">{m["admin.posts.author_field"]()}</Label>
                <Input
                  id="post-author"
                  onChange={(e) => setForm((prev) => ({ ...prev, authorName: e.target.value }))}
                  placeholder={m["admin.posts.author_placeholder"]()}
                  value={form.authorName}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="post-category">{m["admin.posts.category_field"]()}</Label>
                <Input
                  id="post-category"
                  onChange={(e) => setForm((prev) => ({ ...prev, categories: e.target.value }))}
                  placeholder={m["admin.posts.category_placeholder"]()}
                  value={form.categories}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="post-status">{m["admin.posts.status_field"]()}</Label>
                <NativeSelect
                  className="w-full"
                  id="post-status"
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      status: e.target.value === "published" ? "published" : "draft",
                    }))
                  }
                  value={form.status}
                >
                  <NativeSelectOption value="draft">
                    {m["admin.posts.status_draft"]()}
                  </NativeSelectOption>
                  <NativeSelectOption value="published">
                    {m["admin.posts.status_published"]()}
                  </NativeSelectOption>
                </NativeSelect>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="post-desc">{m["admin.posts.description_field"]()}</Label>
              <Input
                id="post-desc"
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder={m["admin.posts.description_placeholder"]()}
                value={form.description}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="post-content">{m["admin.posts.content_field"]()}</Label>
              <Textarea
                id="post-content"
                onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                placeholder={m["admin.posts.content_placeholder"]()}
                rows={6}
                value={form.content}
              />
            </div>

            <DialogFooter>
              <Button onClick={() => setDialogOpen(false)} type="button" variant="outline">
                {m["admin.posts.cancel"]()}
              </Button>
              <Button disabled={isSubmitting} type="submit">
                {m["admin.posts.save"]()}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
