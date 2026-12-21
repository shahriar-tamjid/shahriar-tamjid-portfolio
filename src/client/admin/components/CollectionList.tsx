import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ContentStatus } from "@shared/schemas";
import {
  deleteItem,
  duplicateItem,
  errorMessage,
  listItems,
  reorderItems,
  setItemStatus,
} from "@/admin/lib/adminApi";
import {
  Badge,
  ConfirmDialog,
  ErrorNotice,
  LoadingBlock,
  PageHeader,
  useToast,
} from "@/admin/components/ui";
import SortableList from "@/admin/components/SortableList";

export interface CollectionRow {
  id: number;
  title: string;
  slug?: string;
  status: ContentStatus;
  position: number;
}

interface CollectionListPageProps<T extends CollectionRow> {
  title: string;
  subtitle: string;
  /** API path under /api/admin, for example "projects". */
  apiPath: string;
  /** Client route base, for example "/admin/projects". */
  basePath: string;
  createLabel: string;
  queryKey: readonly unknown[];
  publicHref: (item: T) => string;
  searchText: (item: T) => string;
  meta: (item: T) => string;
  itemNoun: string;
}

type OptimisticContext<T> = { prev: T[] | undefined };

/**
 * Shared list screen for Projects, Services, Store and Blog:
 * search, status filter, drag/keyboard reorder, publish toggle, duplicate and delete.
 */
export function CollectionListPage<T extends CollectionRow>({
  title,
  subtitle,
  apiPath,
  basePath,
  createLabel,
  queryKey,
  publicHref,
  searchText,
  meta,
  itemNoun,
}: CollectionListPageProps<T>) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ContentStatus>("all");
  const [toDelete, setToDelete] = useState<T | null>(null);

  const query = useQuery({ queryKey, queryFn: () => listItems<T>(`/${apiPath}`) });
  const items = useMemo(() => query.data ?? [], [query.data]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!needle) return true;
      return searchText(item).toLowerCase().includes(needle);
    });
  }, [items, search, statusFilter, searchText]);

  const reorder = useMutation<void, Error, number[], OptimisticContext<T>>({
    mutationFn: (ids) => reorderItems(`/${apiPath}/reorder`, ids),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey });
      const prev = qc.getQueryData<T[]>(queryKey);
      const byId = new Map(items.map((item) => [item.id, item]));
      const next = ids.map((id) => byId.get(id)).filter((item): item is T => Boolean(item));
      if (next.length === items.length) qc.setQueryData<T[]>(queryKey, next);
      return { prev };
    },
    onError: (_error, _ids, context) => {
      if (context?.prev) qc.setQueryData(queryKey, context.prev);
      toast("Could not save the new order.", "error");
    },
    onSuccess: () => toast("Order saved."),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey });
    },
  });

  const toggle = useMutation<void, Error, T, OptimisticContext<T>>({
    mutationFn: (item) =>
      setItemStatus(`/${apiPath}/${item.id}/status`, item.status === "published" ? "draft" : "published"),
    onMutate: async (item) => {
      await qc.cancelQueries({ queryKey });
      const prev = qc.getQueryData<T[]>(queryKey);
      const nextStatus: ContentStatus = item.status === "published" ? "draft" : "published";
      qc.setQueryData<T[]>(queryKey, (old) =>
        old?.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row))
      );
      return { prev };
    },
    onError: (_error, _item, context) => {
      if (context?.prev) qc.setQueryData(queryKey, context.prev);
      toast("Could not change the status.", "error");
    },
    onSuccess: (_data, item) => toast(item.status === "published" ? "Moved to draft." : "Published."),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
  });

  const duplicate = useMutation<T, Error, T>({
    mutationFn: (item) => duplicateItem<T>(`/${apiPath}/${item.id}/duplicate`),
    onSuccess: (created) => {
      toast(`Created draft “${created.title}”.`);
      void qc.invalidateQueries({ queryKey });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  const remove = useMutation<void, Error, T>({
    mutationFn: (item) => deleteItem(`/${apiPath}/${item.id}`),
    onSuccess: (_data, item) => {
      toast(`Deleted “${item.title}”.`);
      setToDelete(null);
      void qc.invalidateQueries({ queryKey });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
    onError: (error) => {
      toast(errorMessage(error), "error");
      setToDelete(null);
    },
  });

  return (
    <div className="admin-stack">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <Link className="admin-btn admin-btn-primary" to={`${basePath}/new`}>
            {createLabel}
          </Link>
        }
      />

      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "flex-end" }}>
        <div style={{ flex: "1 1 14rem", maxWidth: "22rem" }}>
          <label className="admin-label" htmlFor="admin-list-search">
            Search {title.toLowerCase()}
          </label>
          <input
            id="admin-list-search"
            className="admin-input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title or slug"
          />
        </div>
        <div style={{ flex: "0 1 11rem" }}>
          <label className="admin-label" htmlFor="admin-list-status">
            Status
          </label>
          <select
            id="admin-list-status"
            className="admin-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as "all" | ContentStatus)}
          >
            <option value="all">All</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </div>
      </div>

      {query.isPending ? (
        <LoadingBlock label={`Loading ${title.toLowerCase()}`} />
      ) : query.isError ? (
        <ErrorNotice message={`Could not load ${title.toLowerCase()}.`} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <div className="admin-card" style={{ padding: "1.5rem" }}>
          <p className="admin-subtitle">No {itemNoun}s yet. Use “{createLabel}” to add the first one.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-card" style={{ padding: "1.5rem" }}>
          <p className="admin-subtitle">No {itemNoun}s match the current search or filter.</p>
        </div>
      ) : (
        <>
          <p className="admin-help">
            Drag the handle, or focus it and press Space then the arrow keys, to change the order. The order on the
            public site updates after you drop.
          </p>
          <SortableList
            label={`${title} in display order`}
            items={filtered}
            onReorder={(ids) => {
              if (statusFilter !== "all" || search.trim() !== "") {
                toast("Clear the search and status filter before reordering.", "error");
                return;
              }
              reorder.mutate(ids);
            }}
            render={(item, handle) => (
              <div className="admin-list-row" style={{ flexWrap: "wrap" }}>
                {handle}
                <div style={{ flex: "1 1 12rem", minWidth: 0 }}>
                  <div style={{ fontWeight: 500, overflowWrap: "anywhere" }}>{item.title}</div>
                  <div style={{ fontSize: "0.75rem", color: "rgb(250 250 250 / 0.45)", overflowWrap: "anywhere" }}>
                    {meta(item)}
                  </div>
                </div>
                <Badge tone={item.status === "published" ? "teal" : "amber"}>
                  {item.status === "published" ? "Published" : "Draft"}
                </Badge>
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  <Link className="admin-btn admin-btn-outline admin-btn-sm" to={`${basePath}/${item.id}`}>
                    Edit
                  </Link>
                  {item.status === "published" ? (
                    <a
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      href={publicHref(item)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open in site
                    </a>
                  ) : null}
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    onClick={() => toggle.mutate(item)}
                    disabled={toggle.isPending}
                  >
                    {item.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    onClick={() => duplicate.mutate(item)}
                    disabled={duplicate.isPending}
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-danger admin-btn-sm"
                    onClick={() => setToDelete(item)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          />
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete this ${itemNoun}?`}
        message={
          toDelete
            ? `“${toDelete.title}” will be removed from the site. This cannot be undone.`
            : ""
        }
        busy={remove.isPending}
        onConfirm={() => {
          if (toDelete) remove.mutate(toDelete);
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
