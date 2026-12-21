import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { errorMessage, getItem } from "@/admin/lib/adminApi";
import { ErrorNotice, Field, LoadingBlock } from "@/admin/components/ui";

/** Load one admin record and render a form with it. */
export function RecordLoader<T>({
  queryKey,
  path,
  children,
  backTo,
}: {
  queryKey: readonly unknown[];
  path: string;
  children: (item: T) => ReactNode;
  backTo: string;
}) {
  const query = useQuery({ queryKey, queryFn: () => getItem<T>(path) });
  if (query.isPending) return <LoadingBlock />;
  if (query.isError) {
    return (
      <div className="admin-stack">
        <ErrorNotice message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        <Link className="admin-btn admin-btn-outline" to={backTo} style={{ maxWidth: "max-content" }}>
          Back to list
        </Link>
      </div>
    );
  }
  return <>{children(query.data)}</>;
}

/** Simple slug suggestion from a title. */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

/**
 * Repeatable list of single-line text inputs (details, stack) or paragraphs
 * (blog content) with add, remove, and move up/down controls.
 */
export function RepeatableList({
  id,
  label,
  items,
  onChange,
  placeholder,
  addLabel = "Add item",
  multiline = false,
  error,
  help,
}: {
  id: string;
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  addLabel?: string;
  multiline?: boolean;
  error?: string | string[];
  help?: string;
}) {
  const update = (index: number, value: string) => {
    const next = items.slice();
    next[index] = value;
    onChange(next);
  };
  const remove = (index: number) => onChange(items.filter((_, i) => i !== index));
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = items.slice();
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  return (
    <Field label={label} htmlFor={`${id}-0`} error={error} help={help}>
      <div className="admin-stack" style={{ gap: "0.5rem" }}>
        {items.length === 0 ? <p className="admin-help">Nothing here yet.</p> : null}
        {items.map((value, index) => (
          <div key={index} style={{ display: "flex", gap: "0.4rem", alignItems: multiline ? "flex-start" : "center" }}>
            {multiline ? (
              <textarea
                id={`${id}-${index}`}
                className="admin-textarea"
                aria-label={`${label} ${index + 1}`}
                value={value}
                placeholder={placeholder}
                onChange={(event) => update(index, event.target.value)}
                rows={4}
              />
            ) : (
              <input
                id={`${id}-${index}`}
                className="admin-input"
                aria-label={`${label} ${index + 1}`}
                value={value}
                placeholder={placeholder}
                onChange={(event) => update(index, event.target.value)}
              />
            )}
            <button
              type="button"
              className="admin-icon-btn"
              aria-label={`Move ${label} ${index + 1} up`}
              onClick={() => move(index, -1)}
              disabled={index === 0}
            >
              ↑
            </button>
            <button
              type="button"
              className="admin-icon-btn"
              aria-label={`Move ${label} ${index + 1} down`}
              onClick={() => move(index, 1)}
              disabled={index === items.length - 1}
            >
              ↓
            </button>
            <button
              type="button"
              className="admin-icon-btn"
              aria-label={`Remove ${label} ${index + 1}`}
              onClick={() => remove(index)}
            >
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => onChange([...items, ""])}>
          {addLabel}
        </button>
      </div>
    </Field>
  );
}

/** Drop empty rows and trim repeated list values before saving. */
export function cleanList(items: string[]): string[] {
  return items.map((item) => item.trim()).filter((item) => item.length > 0);
}

export function FormActions({
  dirty,
  saving,
  onSave,
  onSaveAndPublish,
  saveLabel = "Save",
}: {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onSaveAndPublish?: () => void;
  saveLabel?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        gap: "0.5rem",
        alignItems: "center",
        flexWrap: "wrap",
        marginTop: "0.5rem",
      }}
    >
      <button type="button" className="admin-btn admin-btn-primary" onClick={onSave} disabled={saving}>
        {saving ? "Saving…" : saveLabel}
      </button>
      {onSaveAndPublish ? (
        <button type="button" className="admin-btn admin-btn-outline" onClick={onSaveAndPublish} disabled={saving}>
          Save and publish
        </button>
      ) : null}
      <span aria-live="polite" style={{ fontSize: "0.78rem", color: "rgb(250 250 250 / 0.5)" }}>
        {dirty ? "Unsaved changes" : "All changes saved"}
      </span>
    </div>
  );
}
