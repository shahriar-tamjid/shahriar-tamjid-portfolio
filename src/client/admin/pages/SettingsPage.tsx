import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SiteSettingsDTO } from "@shared/schemas";
import { errorMessage, fetchSettings, fieldErrors, saveSettings } from "@/admin/lib/adminApi";
import { ErrorNotice, Field, LoadingBlock, PageHeader, useToast, useUnsavedChanges } from "@/admin/components/ui";
import { FormActions } from "@/admin/components/FormKit";
import ImagePicker from "@/admin/components/ImagePicker";
import { NavEditor, SocialsEditor, TechLogosEditor } from "@/admin/pages/SettingsLists";

export default function SettingsPage() {
  const query = useQuery({ queryKey: ["admin", "settings"], queryFn: fetchSettings });

  return (
    <div className="admin-stack">
      <PageHeader title="Site settings" subtitle="Identity, images and SEO for the whole site." />
      {query.isPending ? (
        <LoadingBlock label="Loading settings" />
      ) : query.isError ? (
        <ErrorNotice message="Could not load site settings." onRetry={() => void query.refetch()} />
      ) : (
        <SettingsForm initial={query.data} />
      )}
      <SocialsEditor />
      <NavEditor />
      <TechLogosEditor />
    </div>
  );
}

function SettingsForm({ initial }: { initial: SiteSettingsDTO }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState<SiteSettingsDTO>(initial);
  const [baseline, setBaseline] = useState(JSON.stringify(initial));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const dirty = JSON.stringify(form) !== baseline;
  useUnsavedChanges(dirty);

  const set = <K extends keyof SiteSettingsDTO>(key: K, value: SiteSettingsDTO[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = useMutation<SiteSettingsDTO, Error, void>({
    mutationFn: () => saveSettings(form),
    onSuccess: (item) => {
      setForm(item);
      setBaseline(JSON.stringify(item));
      setErrors({});
      toast("Site settings saved.");
      void qc.invalidateQueries({ queryKey: ["admin", "settings"] });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  return (
    <form
      className="admin-card admin-stack"
      style={{ padding: "1.25rem" }}
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
      noValidate
      aria-label="Site settings"
    >
      <h2 className="admin-eyebrow">Identity</h2>
      <div className="admin-grid-2">
        <Field label="Site name" htmlFor="settings-name" error={errors.name}>
          <input
            id="settings-name"
            className="admin-input"
            value={form.name}
            onChange={(event) => set("name", event.target.value)}
            aria-invalid={errors.name ? "true" : undefined}
          />
        </Field>
        <Field label="First name" htmlFor="settings-first-name" error={errors.firstName}>
          <input
            id="settings-first-name"
            className="admin-input"
            value={form.firstName}
            onChange={(event) => set("firstName", event.target.value)}
            aria-invalid={errors.firstName ? "true" : undefined}
          />
        </Field>
        <Field label="Role" htmlFor="settings-role" error={errors.role}>
          <input
            id="settings-role"
            className="admin-input"
            value={form.role}
            onChange={(event) => set("role", event.target.value)}
            aria-invalid={errors.role ? "true" : undefined}
          />
        </Field>
        <Field label="Email" htmlFor="settings-email" error={errors.email}>
          <input
            id="settings-email"
            className="admin-input"
            type="email"
            value={form.email}
            onChange={(event) => set("email", event.target.value)}
            aria-invalid={errors.email ? "true" : undefined}
          />
        </Field>
      </div>

      <Field label="Tagline" htmlFor="settings-tagline" error={errors.tagline}>
        <input
          id="settings-tagline"
          className="admin-input"
          value={form.tagline}
          onChange={(event) => set("tagline", event.target.value)}
          aria-invalid={errors.tagline ? "true" : undefined}
        />
      </Field>

      <Field label="Bio" htmlFor="settings-bio" error={errors.bio}>
        <textarea
          id="settings-bio"
          className="admin-textarea"
          rows={5}
          value={form.bio}
          onChange={(event) => set("bio", event.target.value)}
          aria-invalid={errors.bio ? "true" : undefined}
        />
      </Field>

      <Field
        label="Availability status"
        htmlFor="settings-availability"
        error={errors.availabilityStatus}
        help="Shown next to the status dot, for example “Available for work”."
      >
        <input
          id="settings-availability"
          className="admin-input"
          value={form.availabilityStatus}
          onChange={(event) => set("availabilityStatus", event.target.value)}
          aria-invalid={errors.availabilityStatus ? "true" : undefined}
        />
      </Field>

      <h2 className="admin-eyebrow" style={{ marginTop: "0.5rem" }}>
        Images
      </h2>
      <div className="admin-grid-2">
        <ImagePicker
          id="settings-hero-image"
          label="Hero image"
          value={form.heroImage}
          onChange={(value) => set("heroImage", value)}
          error={errors.heroImage}
        />
        <ImagePicker
          id="settings-navbar-image"
          label="Navbar image"
          value={form.navbarImage}
          onChange={(value) => set("navbarImage", value)}
          error={errors.navbarImage}
        />
      </div>

      <h2 className="admin-eyebrow" style={{ marginTop: "0.5rem" }}>
        SEO
      </h2>
      <Field label="Meta title" htmlFor="settings-meta-title" error={errors.metaTitle}>
        <input
          id="settings-meta-title"
          className="admin-input"
          value={form.metaTitle}
          onChange={(event) => set("metaTitle", event.target.value)}
          aria-invalid={errors.metaTitle ? "true" : undefined}
        />
      </Field>
      <Field label="Meta description" htmlFor="settings-meta-description" error={errors.metaDescription}>
        <textarea
          id="settings-meta-description"
          className="admin-textarea"
          rows={2}
          value={form.metaDescription}
          onChange={(event) => set("metaDescription", event.target.value)}
          aria-invalid={errors.metaDescription ? "true" : undefined}
        />
      </Field>

      <FormActions dirty={dirty} saving={save.isPending} onSave={() => save.mutate()} />
    </form>
  );
}
