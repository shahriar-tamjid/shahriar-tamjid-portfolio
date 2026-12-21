import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PAGE_COPY_GROUPS } from "@shared/copy-defaults";
import { errorMessage, fetchCopy, saveCopy, type CopyResponse } from "@/admin/lib/adminApi";
import { ErrorNotice, LoadingBlock, PageHeader, useToast, useUnsavedChanges } from "@/admin/components/ui";
import { FormActions } from "@/admin/components/FormKit";

function buildValues(data: CopyResponse): Record<string, string> {
  const next: Record<string, string> = {};
  for (const key of Object.keys(data.defaults)) {
    next[key] = data.values[key] ?? data.defaults[key];
  }
  return next;
}

export default function CopyPage() {
  const query = useQuery({ queryKey: ["admin", "copy"], queryFn: fetchCopy });
  return (
    <div className="admin-stack">
      <PageHeader title="Page copy" subtitle="Every fixed string on the public site, grouped by page." />
      {query.isPending ? (
        <LoadingBlock label="Loading page copy" />
      ) : query.isError ? (
        <ErrorNotice message="Could not load page copy." onRetry={() => void query.refetch()} />
      ) : (
        <CopyForm key={query.dataUpdatedAt} initial={query.data} />
      )}
    </div>
  );
}

function CopyForm({ initial }: { initial: CopyResponse }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [values, setValues] = useState<Record<string, string>>(() => buildValues(initial));
  const [baseline, setBaseline] = useState(() => JSON.stringify(buildValues(initial)));
  const dirty = JSON.stringify(values) !== baseline;
  useUnsavedChanges(dirty);

  const defaults = initial.defaults;

  const save = useMutation<void, Error, Record<string, string>>({
    mutationFn: (payload) => saveCopy(payload),
    onSuccess: (_data, payload) => {
      setBaseline(JSON.stringify(payload));
      toast("Page copy saved.");
      void qc.invalidateQueries({ queryKey: ["admin", "copy"] });
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  return (
    <form
      className="admin-stack"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(values);
      }}
      noValidate
      aria-label="Page copy"
    >
      {PAGE_COPY_GROUPS.map((group) => (
        <section key={group.label} className="admin-card admin-stack" style={{ padding: "1.25rem" }} aria-labelledby={`copy-${group.label}`}>
          <h2 id={`copy-${group.label}`} className="admin-eyebrow">
            {group.label}
          </h2>
          {group.keys.map((key) => {
            const current = values[key] ?? defaults[key] ?? "";
            const fallback = defaults[key] ?? "";
            const isDefault = current === fallback;
            const multiline = fallback.length > 70 || current.length > 70;
            return (
              <div key={key}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                  <label className="admin-label" htmlFor={`copy-${key}`} style={{ marginBottom: 0 }}>
                    <code style={{ fontSize: "0.75rem", color: "#5eead4" }}>{key}</code>
                  </label>
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost admin-btn-sm"
                    onClick={() => setValues((prev) => ({ ...prev, [key]: fallback }))}
                    disabled={isDefault}
                    aria-label={`Reset ${key} to default`}
                  >
                    Reset to default
                  </button>
                </div>
                {multiline ? (
                  <textarea
                    id={`copy-${key}`}
                    className="admin-textarea"
                    style={{ marginTop: "0.35rem" }}
                    value={current}
                    onChange={(event) => setValues((prev) => ({ ...prev, [key]: event.target.value }))}
                  />
                ) : (
                  <input
                    id={`copy-${key}`}
                    className="admin-input"
                    style={{ marginTop: "0.35rem" }}
                    value={current}
                    onChange={(event) => setValues((prev) => ({ ...prev, [key]: event.target.value }))}
                  />
                )}
                <p className="admin-help">
                  Default: <span style={{ color: "rgb(250 250 250 / 0.65)" }}>{fallback || "(empty)"}</span>
                </p>
              </div>
            );
          })}
        </section>
      ))}
      <FormActions dirty={dirty} saving={save.isPending} onSave={() => save.mutate(values)} saveLabel="Save all copy" />
    </form>
  );
}
