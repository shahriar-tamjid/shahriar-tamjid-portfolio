import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ContentStatus } from "@shared/schemas";
import { createItem, errorMessage, fieldErrors, updateItem, type AdminStoreItem } from "@/admin/lib/adminApi";
import { FormActions, RecordLoader, slugify } from "@/admin/components/FormKit";
import { Field, PageHeader, useToast, useUnsavedChanges } from "@/admin/components/ui";
import ImagePicker from "@/admin/components/ImagePicker";
import { CollectionListPage } from "@/admin/components/CollectionList";

export function StoreListPage() {
  return (
    <CollectionListPage<AdminStoreItem>
      title="Store"
      subtitle="Products shown on the store page, with affiliate links."
      apiPath="store"
      basePath="/admin/store"
      createLabel="New store item"
      queryKey={["admin", "store"]}
      publicHref={() => "/store"}
      searchText={(item) => `${item.title} ${item.slug}`}
      meta={(item) => `${item.price}${item.oldPrice ? ` (was ${item.oldPrice})` : ""}`}
      itemNoun="store item"
    />
  );
}

interface StoreForm {
  slug: string;
  title: string;
  description: string;
  price: string;
  oldPrice: string;
  image: string;
  badge: string;
  affiliateUrl: string;
  status: ContentStatus;
}

const EMPTY_STORE: StoreForm = {
  slug: "",
  title: "",
  description: "",
  price: "",
  oldPrice: "",
  image: "",
  badge: "",
  affiliateUrl: "",
  status: "draft",
};

function storeToForm(item: AdminStoreItem): StoreForm {
  return {
    slug: item.slug,
    title: item.title,
    description: item.description,
    price: item.price,
    oldPrice: item.oldPrice,
    image: item.image,
    badge: item.badge ?? "",
    affiliateUrl: item.affiliateUrl,
    status: item.status,
  };
}

export function StoreEditor() {
  const { id } = useParams();
  if (!id) return <StoreFormView id={null} initial={EMPTY_STORE} />;
  return (
    <RecordLoader<AdminStoreItem> queryKey={["admin", "store", id]} path={`/store/${id}`} backTo="/admin/store">
      {(item) => <StoreFormView key={item.id} id={item.id} initial={storeToForm(item)} />}
    </RecordLoader>
  );
}

function StoreFormView({ id, initial }: { id: number | null; initial: StoreForm }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState<StoreForm>(initial);
  const [baseline, setBaseline] = useState(JSON.stringify(initial));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const dirty = JSON.stringify(form) !== baseline;
  useUnsavedChanges(dirty);

  const set = <K extends keyof StoreForm>(key: K, value: StoreForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = useMutation<AdminStoreItem, Error, ContentStatus>({
    mutationFn: (status) => {
      const payload = {
        slug: form.slug.trim() ? form.slug.trim() : undefined,
        title: form.title,
        description: form.description,
        price: form.price,
        oldPrice: form.oldPrice,
        image: form.image,
        badge: form.badge.trim() ? form.badge.trim() : undefined,
        affiliateUrl: form.affiliateUrl,
        status,
      };
      return id === null
        ? createItem<AdminStoreItem>("/store", payload)
        : updateItem<AdminStoreItem>(`/store/${id}`, payload);
    },
    onSuccess: (item, status) => {
      setErrors({});
      const next = storeToForm(item);
      setForm(next);
      setBaseline(JSON.stringify(next));
      toast(status === "published" ? "Store item saved and published." : "Store item saved.");
      void qc.invalidateQueries({ queryKey: ["admin", "store"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      if (id === null) navigate(`/admin/store/${item.id}`, { replace: true });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  return (
    <div className="admin-stack">
      <PageHeader
        title={id === null ? "New store item" : "Edit store item"}
        subtitle={id === null ? "Add a product to the store." : `Editing store item #${id}`}
        actions={
          <Link className="admin-btn admin-btn-outline" to="/admin/store">
            Back to store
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
        <Field label="Title" htmlFor="store-title" error={errors.title}>
          <input
            id="store-title"
            className="admin-input"
            value={form.title}
            onChange={(event) => set("title", event.target.value)}
            aria-invalid={errors.title ? "true" : undefined}
            required
          />
        </Field>

        <Field
          label="Slug"
          htmlFor="store-slug"
          error={errors.slug}
          help="Used for the product anchor on the store page."
        >
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <input
              id="store-slug"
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

        <Field label="Description" htmlFor="store-description" error={errors.description}>
          <textarea
            id="store-description"
            className="admin-textarea"
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
            aria-invalid={errors.description ? "true" : undefined}
            rows={3}
          />
        </Field>

        <div className="admin-grid-2">
          <Field label="Price" htmlFor="store-price" error={errors.price}>
            <input
              id="store-price"
              className="admin-input"
              value={form.price}
              onChange={(event) => set("price", event.target.value)}
              placeholder="For example: $19"
              aria-invalid={errors.price ? "true" : undefined}
            />
          </Field>
          <Field label="Old price" htmlFor="store-old-price" error={errors.oldPrice} help="Optional. Shown crossed out.">
            <input
              id="store-old-price"
              className="admin-input"
              value={form.oldPrice}
              onChange={(event) => set("oldPrice", event.target.value)}
              aria-invalid={errors.oldPrice ? "true" : undefined}
            />
          </Field>
        </div>

        <ImagePicker
          id="store-image"
          label="Image"
          value={form.image}
          onChange={(value) => set("image", value)}
          error={errors.image}
        />

        <Field label="Badge" htmlFor="store-badge" error={errors.badge} help="Optional label.">
          <input
            id="store-badge"
            className="admin-input"
            value={form.badge}
            onChange={(event) => set("badge", event.target.value)}
            aria-invalid={errors.badge ? "true" : undefined}
          />
        </Field>

        <Field label="Affiliate URL" htmlFor="store-affiliate-url" error={errors.affiliateUrl}>
          <input
            id="store-affiliate-url"
            className="admin-input"
            value={form.affiliateUrl}
            onChange={(event) => set("affiliateUrl", event.target.value)}
            placeholder="https://…"
            aria-invalid={errors.affiliateUrl ? "true" : undefined}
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
