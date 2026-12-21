import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ContentStatus } from "@shared/schemas";
import { createItem, errorMessage, fieldErrors, updateItem, type AdminBlogPost } from "@/admin/lib/adminApi";
import { FormActions, RecordLoader, RepeatableList, cleanList, slugify } from "@/admin/components/FormKit";
import { Field, PageHeader, useToast, useUnsavedChanges } from "@/admin/components/ui";
import ImagePicker from "@/admin/components/ImagePicker";
import { CollectionListPage } from "@/admin/components/CollectionList";

export function BlogListPage() {
  return (
    <CollectionListPage<AdminBlogPost>
      title="Blog"
      subtitle="Blog posts shown on the blog page and the home page."
      apiPath="blog"
      basePath="/admin/blog"
      createLabel="New blog post"
      queryKey={["admin", "blog"]}
      publicHref={(item) => `/blog/${item.slug}`}
      searchText={(item) => `${item.title} ${item.slug} ${item.tag ?? ""}`}
      meta={(item) => `${item.publishedOn} · /blog/${item.slug}`}
      itemNoun="blog post"
    />
  );
}

interface BlogForm {
  slug: string;
  title: string;
  description: string;
  publishedOn: string;
  image: string;
  tag: string;
  badge: string;
  content: string[];
  status: ContentStatus;
}

function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function emptyBlog(): BlogForm {
  return {
    slug: "",
    title: "",
    description: "",
    publishedOn: todayIso(),
    image: "",
    tag: "",
    badge: "",
    content: [],
    status: "draft",
  };
}

function blogToForm(item: AdminBlogPost): BlogForm {
  return {
    slug: item.slug,
    title: item.title,
    description: item.description,
    publishedOn: item.publishedOn,
    image: item.image,
    tag: item.tag ?? "",
    badge: item.badge ?? "",
    content: item.content,
    status: item.status,
  };
}

export function BlogEditor() {
  const { id } = useParams();
  if (!id) return <BlogFormView id={null} initial={emptyBlog()} />;
  return (
    <RecordLoader<AdminBlogPost> queryKey={["admin", "blog", id]} path={`/blog/${id}`} backTo="/admin/blog">
      {(item) => <BlogFormView key={item.id} id={item.id} initial={blogToForm(item)} />}
    </RecordLoader>
  );
}

function BlogFormView({ id, initial }: { id: number | null; initial: BlogForm }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState<BlogForm>(initial);
  const [baseline, setBaseline] = useState(JSON.stringify(initial));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const dirty = JSON.stringify(form) !== baseline;
  useUnsavedChanges(dirty);

  const set = <K extends keyof BlogForm>(key: K, value: BlogForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = useMutation<AdminBlogPost, Error, ContentStatus>({
    mutationFn: (status) => {
      const payload = {
        slug: form.slug.trim() ? form.slug.trim() : undefined,
        title: form.title,
        description: form.description,
        publishedOn: form.publishedOn,
        image: form.image,
        tag: form.tag.trim() ? form.tag.trim() : undefined,
        badge: form.badge.trim() ? form.badge.trim() : undefined,
        content: cleanList(form.content),
        status,
      };
      return id === null
        ? createItem<AdminBlogPost>("/blog", payload)
        : updateItem<AdminBlogPost>(`/blog/${id}`, payload);
    },
    onSuccess: (item, status) => {
      setErrors({});
      const next = blogToForm(item);
      setForm(next);
      setBaseline(JSON.stringify(next));
      toast(status === "published" ? "Blog post saved and published." : "Blog post saved.");
      void qc.invalidateQueries({ queryKey: ["admin", "blog"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      if (id === null) navigate(`/admin/blog/${item.id}`, { replace: true });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  return (
    <div className="admin-stack">
      <PageHeader
        title={id === null ? "New blog post" : "Edit blog post"}
        subtitle={id === null ? "Write a new post." : `Editing post #${id}`}
        actions={
          <Link className="admin-btn admin-btn-outline" to="/admin/blog">
            Back to blog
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
        <Field label="Title" htmlFor="blog-title" error={errors.title}>
          <input
            id="blog-title"
            className="admin-input"
            value={form.title}
            onChange={(event) => set("title", event.target.value)}
            aria-invalid={errors.title ? "true" : undefined}
            required
          />
        </Field>

        <Field
          label="Slug"
          htmlFor="blog-slug"
          error={errors.slug}
          help="The URL is /blog/<slug>. Changing it changes the live URL."
        >
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <input
              id="blog-slug"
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

        <Field label="Description" htmlFor="blog-description" error={errors.description}>
          <textarea
            id="blog-description"
            className="admin-textarea"
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
            aria-invalid={errors.description ? "true" : undefined}
            rows={3}
          />
        </Field>

        <div className="admin-grid-2">
          <Field label="Published date" htmlFor="blog-published-on" error={errors.publishedOn}>
            <input
              id="blog-published-on"
              className="admin-input"
              type="date"
              value={form.publishedOn}
              onChange={(event) => set("publishedOn", event.target.value)}
              aria-invalid={errors.publishedOn ? "true" : undefined}
            />
          </Field>
          <Field label="Tag" htmlFor="blog-tag" error={errors.tag} help="Optional. Shown next to the date.">
            <input
              id="blog-tag"
              className="admin-input"
              value={form.tag}
              onChange={(event) => set("tag", event.target.value)}
              aria-invalid={errors.tag ? "true" : undefined}
            />
          </Field>
        </div>

        <ImagePicker
          id="blog-image"
          label="Cover image"
          value={form.image}
          onChange={(value) => set("image", value)}
          error={errors.image}
        />

        <Field label="Badge" htmlFor="blog-badge" error={errors.badge} help="Optional label.">
          <input
            id="blog-badge"
            className="admin-input"
            value={form.badge}
            onChange={(event) => set("badge", event.target.value)}
            aria-invalid={errors.badge ? "true" : undefined}
          />
        </Field>

        <RepeatableList
          id="blog-content"
          label="Paragraphs"
          items={form.content}
          onChange={(items) => set("content", items)}
          placeholder="Write one paragraph of the post"
          addLabel="Add paragraph"
          multiline
          error={errors.content}
        />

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
