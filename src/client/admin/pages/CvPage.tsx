import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminFetch, errorMessage, fieldErrors, reorderItems, updateItem, type CvDTO } from "@/admin/lib/adminApi";
import {
  ConfirmDialog,
  ErrorNotice,
  Field,
  LoadingBlock,
  Modal,
  PageHeader,
  useToast,
} from "@/admin/components/ui";
import SortableList from "@/admin/components/SortableList";

type SectionKey = keyof CvDTO;

interface FieldDef {
  key: string;
  label: string;
  textarea?: boolean;
  optional?: boolean;
  placeholder?: string;
}

interface SectionConfig {
  section: SectionKey;
  title: string;
  addLabel: string;
  itemNoun: string;
  fields: FieldDef[];
  summary: (item: Record<string, unknown>) => string;
  valuesFrom: (item: Record<string, unknown>) => Record<string, string>;
  payloadFrom: (values: Record<string, string>) => Record<string, unknown>;
}

const str = (value: unknown): string => (typeof value === "string" ? value : value == null ? "" : String(value));

const SECTIONS: SectionConfig[] = [
  {
    section: "education",
    title: "Education",
    addLabel: "Add education",
    itemNoun: "education entry",
    fields: [
      { key: "title", label: "Title" },
      { key: "institution", label: "Institution" },
      { key: "location", label: "Location" },
      { key: "startYear", label: "Start year", placeholder: "2020" },
      { key: "endYear", label: "End year", placeholder: "2024" },
    ],
    summary: (item) => `${str(item.title)} — ${str(item.institution)}`,
    valuesFrom: (item) => ({
      title: str(item.title),
      institution: str(item.institution),
      location: str(item.location),
      startYear: str(item.startYear),
      endYear: str(item.endYear),
    }),
    payloadFrom: (values) => ({
      title: values.title,
      institution: values.institution,
      location: values.location,
      startYear: values.startYear,
      endYear: values.endYear,
    }),
  },
  {
    section: "experience",
    title: "Experience",
    addLabel: "Add experience",
    itemNoun: "experience entry",
    fields: [
      { key: "role", label: "Role" },
      { key: "company", label: "Company" },
      { key: "location", label: "Location" },
      { key: "startYear", label: "Start year", placeholder: "2024" },
      { key: "endYear", label: "End year", optional: true, placeholder: "Leave empty for Present" },
      { key: "description", label: "Description", textarea: true },
    ],
    summary: (item) => `${str(item.role)} — ${str(item.company)}`,
    valuesFrom: (item) => ({
      role: str(item.role),
      company: str(item.company),
      location: str(item.location),
      startYear: str(item.startYear),
      endYear: str(item.endYear),
      description: str(item.description),
    }),
    payloadFrom: (values) => ({
      role: values.role,
      company: values.company,
      location: values.location,
      startYear: values.startYear,
      endYear: values.endYear,
      description: values.description,
    }),
  },
  {
    section: "certifications",
    title: "Certifications",
    addLabel: "Add certification",
    itemNoun: "certification",
    fields: [
      { key: "title", label: "Title" },
      { key: "url", label: "URL", optional: true, placeholder: "https://… or #" },
    ],
    summary: (item) => str(item.title),
    valuesFrom: (item) => ({ title: str(item.title), url: str(item.url) }),
    payloadFrom: (values) => ({ title: values.title, url: values.url }),
  },
  {
    section: "skills",
    title: "Skills",
    addLabel: "Add skill",
    itemNoun: "skill",
    fields: [{ key: "name", label: "Skill name" }],
    summary: (item) => str(item.name),
    valuesFrom: (item) => ({ name: str(item.name) }),
    payloadFrom: (values) => ({ name: values.name }),
  },
];

export default function CvPage() {
  const query = useQuery({ queryKey: ["admin", "cv"], queryFn: () => adminFetch<CvDTO>("/cv") });

  return (
    <div className="admin-stack">
      <PageHeader title="CV" subtitle="Education, experience, certifications and skills shown on the CV page." />
      {query.isPending ? (
        <LoadingBlock label="Loading CV" />
      ) : query.isError ? (
        <ErrorNotice message="Could not load the CV." onRetry={() => void query.refetch()} />
      ) : (
        SECTIONS.map((config) => (
          <CvSection
            key={config.section}
            config={config}
            items={(query.data[config.section] ?? []) as unknown as Array<{ id: number } & Record<string, unknown>>}
          />
        ))
      )}
    </div>
  );
}

function CvSection({
  config,
  items,
}: {
  config: SectionConfig;
  items: Array<{ id: number } & Record<string, unknown>>;
}) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [editing, setEditing] = useState<({ id: number } & Record<string, unknown>) | "new" | null>(null);
  const [deleting, setDeleting] = useState<{ id: number } & Record<string, unknown> | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const reorder = useMutation<void, Error, number[]>({
    mutationFn: (ids) => reorderItems(`/cv/${config.section}/reorder`, ids),
    onSuccess: () => {
      toast(`${config.title} order saved.`);
      void qc.invalidateQueries({ queryKey: ["admin", "cv"] });
    },
    onError: (error) => {
      toast(errorMessage(error), "error");
      void qc.invalidateQueries({ queryKey: ["admin", "cv"] });
    },
  });

  const remove = useMutation<unknown, Error, number>({
    mutationFn: (id) => adminFetch<{ ok: boolean }>(`/cv/${config.section}/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      setDeleting(null);
      toast(`${config.title} item deleted.`);
      void qc.invalidateQueries({ queryKey: ["admin", "cv"] });
    },
    onError: (error) => {
      setDeleting(null);
      toast(errorMessage(error), "error");
    },
  });

  const byId = new Map(items.map((item) => [item.id, item]));

  return (
    <section className="admin-card admin-stack" style={{ padding: "1.25rem" }} aria-labelledby={`cv-${config.section}`}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
        <h2 id={`cv-${config.section}`} className="admin-eyebrow">
          {config.title}
        </h2>
        <button
          type="button"
          className="admin-btn admin-btn-primary admin-btn-sm"
          onClick={() => {
            setErrors({});
            setEditing("new");
          }}
        >
          {config.addLabel}
        </button>
      </div>

      {items.length === 0 ? (
        <p className="admin-subtitle">No entries yet.</p>
      ) : (
        <SortableList
          label={`${config.title} entries`}
          items={items.map((item) => ({ id: item.id, title: config.summary(item) }))}
          onReorder={(ids) => reorder.mutate(ids)}
          render={(row, handle) => {
            const item = byId.get(row.id);
            if (!item) return null;
            return (
              <div className="admin-list-row" style={{ flexWrap: "wrap" }}>
                {handle}
                <div style={{ flex: "1 1 12rem", minWidth: 0, fontSize: "0.88rem", overflowWrap: "anywhere" }}>
                  {config.summary(item)}
                </div>
                <div style={{ display: "flex", gap: "0.35rem" }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-outline admin-btn-sm"
                    onClick={() => {
                      setErrors({});
                      setEditing(item);
                    }}
                    aria-label={`Edit ${config.summary(item)}`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-danger admin-btn-sm"
                    onClick={() => setDeleting(item)}
                    aria-label={`Delete ${config.summary(item)}`}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          }}
        />
      )}

      <CvItemModal
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        config={config}
        item={editing === "new" || editing === null ? null : editing}
        open={editing !== null}
        errors={errors}
        onClose={() => setEditing(null)}
        onSubmit={async (values) => {
          const payload = config.payloadFrom(values);
          try {
            if (editing === "new" || editing === null) {
              await adminFetch(`/cv/${config.section}`, { method: "POST", body: JSON.stringify(payload) });
              toast(`${config.title} entry added.`);
            } else {
              await updateItem(`/cv/${config.section}/${editing.id}`, payload);
              toast(`${config.title} entry saved.`);
            }
            setErrors({});
            setEditing(null);
            void qc.invalidateQueries({ queryKey: ["admin", "cv"] });
          } catch (error) {
            setErrors(fieldErrors(error));
            toast(errorMessage(error), "error");
          }
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${config.itemNoun}?`}
        message={deleting ? `“${config.summary(deleting)}” will be removed from the CV page.` : ""}
        busy={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id);
        }}
        onCancel={() => setDeleting(null)}
      />
    </section>
  );
}

function CvItemModal({
  config,
  item,
  open,
  errors,
  onClose,
  onSubmit,
}: {
  config: SectionConfig;
  item: ({ id: number } & Record<string, unknown>) | null;
  open: boolean;
  errors: Record<string, string[]>;
  onClose: () => void;
  onSubmit: (values: Record<string, string>) => Promise<void>;
}): ReactNode {
  const [values, setValues] = useState<Record<string, string>>(() =>
    item ? config.valuesFrom(item) : Object.fromEntries(config.fields.map((field) => [field.key, ""]))
  );
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  return (
    <Modal open={open} onClose={onClose} title={`${item ? "Edit" : "Add"} ${config.itemNoun}`}>
      <form
        className="admin-stack"
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          void onSubmit(values).finally(() => setBusy(false));
        }}
        noValidate
      >
        {config.fields.map((field) => (
          <Field
            key={field.key}
            label={field.optional ? `${field.label} (optional)` : field.label}
            htmlFor={`cv-${config.section}-${field.key}`}
            error={errors[field.key]}
          >
            {field.textarea ? (
              <textarea
                id={`cv-${config.section}-${field.key}`}
                className="admin-textarea"
                rows={4}
                value={values[field.key] ?? ""}
                placeholder={field.placeholder}
                onChange={(event) => setValues((prev) => ({ ...prev, [field.key]: event.target.value }))}
                aria-invalid={errors[field.key] ? "true" : undefined}
              />
            ) : (
              <input
                id={`cv-${config.section}-${field.key}`}
                className="admin-input"
                value={values[field.key] ?? ""}
                placeholder={field.placeholder}
                onChange={(event) => setValues((prev) => ({ ...prev, [field.key]: event.target.value }))}
                aria-invalid={errors[field.key] ? "true" : undefined}
              />
            )}
          </Field>
        ))}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.25rem" }}>
          <button type="button" className="admin-btn admin-btn-outline" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
