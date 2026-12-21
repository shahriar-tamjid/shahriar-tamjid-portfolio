import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ContentStatus } from "@shared/schemas";
import { createItem, errorMessage, fieldErrors, updateItem, type AdminService } from "@/admin/lib/adminApi";
import { FormActions, RecordLoader } from "@/admin/components/FormKit";
import { Field, PageHeader, useToast, useUnsavedChanges } from "@/admin/components/ui";
import { CollectionListPage } from "@/admin/components/CollectionList";

export function ServicesListPage() {
  return (
    <CollectionListPage<AdminService>
      title="Services"
      subtitle="Service cards shown on the services page."
      apiPath="services"
      basePath="/admin/services"
      createLabel="New service"
      queryKey={["admin", "services"]}
      publicHref={() => "/services"}
      searchText={(item) => `${item.title} ${item.description}`}
      meta={(item) => `Icon: ${item.icon}`}
      itemNoun="service"
    />
  );
}

interface ServiceForm {
  title: string;
  description: string;
  badge: string;
  icon: string;
  status: ContentStatus;
}

const EMPTY_SERVICE: ServiceForm = {
  title: "",
  description: "",
  badge: "",
  icon: "terminal",
  status: "draft",
};

export function ServiceEditor() {
  const { id } = useParams();
  if (!id) return <ServiceFormView id={null} initial={EMPTY_SERVICE} />;
  return (
    <RecordLoader<AdminService> queryKey={["admin", "services", id]} path={`/services/${id}`} backTo="/admin/services">
      {(item) => (
        <ServiceFormView
          key={item.id}
          id={item.id}
          initial={{
            title: item.title,
            description: item.description,
            badge: item.badge ?? "",
            icon: item.icon,
            status: item.status,
          }}
        />
      )}
    </RecordLoader>
  );
}

function ServiceFormView({ id, initial }: { id: number | null; initial: ServiceForm }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState<ServiceForm>(initial);
  const [baseline, setBaseline] = useState(JSON.stringify(initial));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const dirty = JSON.stringify(form) !== baseline;
  useUnsavedChanges(dirty);

  const set = <K extends keyof ServiceForm>(key: K, value: ServiceForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = useMutation<AdminService, Error, ContentStatus>({
    mutationFn: (status) => {
      const payload = {
        title: form.title,
        description: form.description,
        badge: form.badge.trim() ? form.badge.trim() : undefined,
        icon: form.icon,
        status,
      };
      return id === null
        ? createItem<AdminService>("/services", payload)
        : updateItem<AdminService>(`/services/${id}`, payload);
    },
    onSuccess: (item, status) => {
      setErrors({});
      const next: ServiceForm = {
        title: item.title,
        description: item.description,
        badge: item.badge ?? "",
        icon: item.icon,
        status: item.status,
      };
      setForm(next);
      setBaseline(JSON.stringify(next));
      toast(status === "published" ? "Service saved and published." : "Service saved.");
      void qc.invalidateQueries({ queryKey: ["admin", "services"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      if (id === null) navigate(`/admin/services/${item.id}`, { replace: true });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  return (
    <div className="admin-stack">
      <PageHeader
        title={id === null ? "New service" : "Edit service"}
        subtitle={id === null ? "Add a service card." : `Editing service #${id}`}
        actions={
          <Link className="admin-btn admin-btn-outline" to="/admin/services">
            Back to services
          </Link>
        }
      />
      <form
        className="admin-card admin-stack"
        style={{ padding: "1.25rem" }}
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate(form.status);
        }}
        noValidate
      >
        <Field label="Title" htmlFor="service-title" error={errors.title}>
          <input
            id="service-title"
            className="admin-input"
            value={form.title}
            onChange={(event) => set("title", event.target.value)}
            aria-invalid={errors.title ? "true" : undefined}
            required
          />
        </Field>

        <Field label="Description" htmlFor="service-description" error={errors.description}>
          <textarea
            id="service-description"
            className="admin-textarea"
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
            aria-invalid={errors.description ? "true" : undefined}
            rows={3}
          />
        </Field>

        <Field label="Badge" htmlFor="service-badge" error={errors.badge} help="Optional label.">
          <input
            id="service-badge"
            className="admin-input"
            value={form.badge}
            onChange={(event) => set("badge", event.target.value)}
            aria-invalid={errors.badge ? "true" : undefined}
          />
        </Field>

        <Field label="Icon" htmlFor="service-icon" error={errors.icon} help="Icon name from the site icon set, for example terminal.">
          <input
            id="service-icon"
            className="admin-input"
            value={form.icon}
            onChange={(event) => set("icon", event.target.value)}
            aria-invalid={errors.icon ? "true" : undefined}
          />
        </Field>

        <FormActions
          dirty={dirty}
          saving={save.isPending}
          onSave={() => save.mutate(form.status)}
          onSaveAndPublish={() => save.mutate("published")}
        />
      </form>
    </div>
  );
}
