import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ContentStatus } from "@shared/schemas";
import {
  createItem,
  errorMessage,
  fieldErrors,
  updateItem,
  type AdminProject,
} from "@/admin/lib/adminApi";
import {
  FormActions,
  RecordLoader,
  RepeatableList,
  cleanList,
  slugify,
} from "@/admin/components/FormKit";
import { Field, PageHeader, useToast, useUnsavedChanges } from "@/admin/components/ui";
import ImagePicker from "@/admin/components/ImagePicker";
import { CollectionListPage } from "@/admin/components/CollectionList";

export function ProjectsListPage() {
  return (
    <CollectionListPage<AdminProject>
      title="Projects"
      subtitle="Projects shown on the home page, the projects list and their detail pages."
      apiPath="projects"
      basePath="/admin/projects"
      createLabel="New project"
      queryKey={["admin", "projects"]}
      publicHref={(item) => `/projects/${item.slug}`}
      searchText={(item) => `${item.title} ${item.slug}`}
      meta={(item) => `/projects/${item.slug}`}
      itemNoun="project"
    />
  );
}

interface ProjectForm {
  slug: string;
  title: string;
  description: string;
  image: string;
  badge: string;
  details: string[];
  stack: string[];
  liveUrl: string;
  status: ContentStatus;
}

const EMPTY_PROJECT: ProjectForm = {
  slug: "",
  title: "",
  description: "",
  image: "",
  badge: "",
  details: [],
  stack: [],
  liveUrl: "",
  status: "draft",
};

function projectToForm(item: AdminProject): ProjectForm {
  return {
    slug: item.slug,
    title: item.title,
    description: item.description,
    image: item.image,
    badge: item.badge ?? "",
    details: item.details,
    stack: item.stack,
    liveUrl: item.liveUrl ?? "",
    status: item.status,
  };
}

export function ProjectEditor() {
  const { id } = useParams();
  if (!id) return <ProjectFormView id={null} initial={EMPTY_PROJECT} />;
  return (
    <RecordLoader<AdminProject>
      queryKey={["admin", "projects", id]}
      path={`/projects/${id}`}
      backTo="/admin/projects"
    >
      {(item) => <ProjectFormView key={item.id} id={item.id} initial={projectToForm(item)} />}
    </RecordLoader>
  );
}

function ProjectFormView({ id, initial }: { id: number | null; initial: ProjectForm }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState<ProjectForm>(initial);
  const [baseline, setBaseline] = useState(JSON.stringify(initial));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const dirty = JSON.stringify(form) !== baseline;
  useUnsavedChanges(dirty);

  const set = <K extends keyof ProjectForm>(key: K, value: ProjectForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = useMutation<AdminProject, Error, ContentStatus>({
    mutationFn: (status) => {
      const payload = {
        slug: form.slug.trim() ? form.slug.trim() : undefined,
        title: form.title,
        description: form.description,
        image: form.image,
        badge: form.badge.trim() ? form.badge.trim() : undefined,
        details: cleanList(form.details),
        stack: cleanList(form.stack),
        liveUrl: form.liveUrl.trim() ? form.liveUrl.trim() : undefined,
        status,
      };
      return id === null ? createItem<AdminProject>("/projects", payload) : updateItem<AdminProject>(`/projects/${id}`, payload);
    },
    onSuccess: (item, status) => {
      setErrors({});
      const next = projectToForm(item);
      setForm(next);
      setBaseline(JSON.stringify(next));
      toast(status === "published" ? "Project saved and published." : "Project saved.");
      void qc.invalidateQueries({ queryKey: ["admin", "projects"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      if (id === null) navigate(`/admin/projects/${item.id}`, { replace: true });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  return (
    <div className="admin-stack">
      <PageHeader
        title={id === null ? "New project" : "Edit project"}
        subtitle={id === null ? "Add a project to the portfolio." : `Editing project #${id}`}
        actions={
          <Link className="admin-btn admin-btn-outline" to="/admin/projects">
            Back to projects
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
        <Field label="Title" htmlFor="project-title" error={errors.title}>
          <input
            id="project-title"
            className="admin-input"
            value={form.title}
            onChange={(event) => set("title", event.target.value)}
            aria-invalid={errors.title ? "true" : undefined}
            required
          />
        </Field>

        <Field
          label="Slug"
          htmlFor="project-slug"
          error={errors.slug}
          help="The URL is /projects/<slug>. Changing it changes the live URL."
        >
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <input
              id="project-slug"
              className="admin-input"
              style={{ flex: "1 1 12rem" }}
              value={form.slug}
              onChange={(event) => set("slug", event.target.value)}
              placeholder="generated from the title"
              aria-invalid={errors.slug ? "true" : undefined}
            />
            <button
              type="button"
              className="admin-btn admin-btn-outline admin-btn-sm"
              onClick={() => set("slug", slugify(form.title))}
            >
              Generate from title
            </button>
          </div>
        </Field>

        <Field label="Description" htmlFor="project-description" error={errors.description}>
          <textarea
            id="project-description"
            className="admin-textarea"
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
            aria-invalid={errors.description ? "true" : undefined}
            rows={3}
          />
        </Field>

        <ImagePicker
          id="project-image"
          label="Image"
          value={form.image}
          onChange={(value) => set("image", value)}
          error={errors.image}
        />

        <Field label="Badge" htmlFor="project-badge" error={errors.badge} help="Optional label, for example “Featured”.">
          <input
            id="project-badge"
            className="admin-input"
            value={form.badge}
            onChange={(event) => set("badge", event.target.value)}
            aria-invalid={errors.badge ? "true" : undefined}
          />
        </Field>

        <RepeatableList
          id="project-stack"
          label="Stack"
          items={form.stack}
          onChange={(items) => set("stack", items)}
          placeholder="For example: TypeScript"
          addLabel="Add stack item"
          error={errors.stack}
        />

        <RepeatableList
          id="project-details"
          label="Detail paragraphs"
          items={form.details}
          onChange={(items) => set("details", items)}
          placeholder="Write one paragraph of the project overview"
          addLabel="Add paragraph"
          multiline
          error={errors.details}
        />

        <Field
          label="Live URL"
          htmlFor="project-live-url"
          error={errors.liveUrl}
          help="Optional. Use # for a placeholder link."
        >
          <input
            id="project-live-url"
            className="admin-input"
            value={form.liveUrl}
            onChange={(event) => set("liveUrl", event.target.value)}
            placeholder="https://…"
            aria-invalid={errors.liveUrl ? "true" : undefined}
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
