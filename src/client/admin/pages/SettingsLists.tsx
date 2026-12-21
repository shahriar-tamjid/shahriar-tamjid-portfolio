import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KNOWN_ROUTES } from "@shared/schemas";
import type { NavItemDTO, SocialDTO, TechLogoDTO } from "@shared/schemas";
import {
  createItem,
  deleteItem,
  errorMessage,
  fieldErrors,
  listItems,
  reorderItems,
  updateItem,
} from "@/admin/lib/adminApi";
import { Badge, ConfirmDialog, ErrorNotice, Field, LoadingBlock, useToast } from "@/admin/components/ui";
import ImagePicker from "@/admin/components/ImagePicker";
import SortableList from "@/admin/components/SortableList";

const ROUTE_LABELS: Record<string, string> = {
  "/": "Home",
  "/projects": "Projects",
  "/services": "Services",
  "/store": "Store",
  "/blog": "Blog",
  "/cv": "CV",
};

/** Generic helper for optimistic reorder on a small list. */
function useSmallReorder<T extends { id: number; position: number }>(
  queryKey: readonly unknown[],
  apiPath: string,
  label: string
) {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation<void, Error, number[], { prev: T[] | undefined }>({
    mutationFn: (ids) => reorderItems(`/${apiPath}/reorder`, ids),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey });
      const prev = qc.getQueryData<T[]>(queryKey);
      if (prev) {
        const byId = new Map(prev.map((item) => [item.id, item]));
        const next = ids.map((id) => byId.get(id)).filter((item): item is T => Boolean(item));
        if (next.length === prev.length) qc.setQueryData<T[]>(queryKey, next);
      }
      return { prev };
    },
    onError: (_error, _ids, context) => {
      if (context?.prev) qc.setQueryData(queryKey, context.prev);
      toast(`Could not save the ${label} order.`, "error");
    },
    onSuccess: () => toast(`${label} order saved.`),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey });
    },
  });
}

// ---------------------------------------------------------------------------
// Socials
// ---------------------------------------------------------------------------

const SOCIALS_KEY = ["admin", "socials"] as const;

function SocialRow({ item, handle }: { item: SocialDTO; handle: ReactNode }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [label, setLabel] = useState(item.label);
  const [url, setUrl] = useState(item.url);
  const [visible, setVisible] = useState(item.visible);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const dirty = label !== item.label || url !== item.url || visible !== item.visible;

  const save = useMutation({
    mutationFn: () => updateItem<SocialDTO>(`/socials/${item.id}`, { platform: item.platform, label, url, visible }),
    onSuccess: () => {
      setErrors({});
      toast("Social link saved.");
      void qc.invalidateQueries({ queryKey: SOCIALS_KEY });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  return (
    <div className="admin-list-row" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
      {handle}
      <div style={{ flex: "0 1 8rem" }}>
        <Field label="Platform" htmlFor={`social-platform-${item.id}`}>
          <input id={`social-platform-${item.id}`} className="admin-input" value={item.platform} readOnly aria-readonly="true" />
        </Field>
      </div>
      <div style={{ flex: "1 1 9rem" }}>
        <Field label="Label" htmlFor={`social-label-${item.id}`} error={errors.label}>
          <input
            id={`social-label-${item.id}`}
            className="admin-input"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            aria-invalid={errors.label ? "true" : undefined}
          />
        </Field>
      </div>
      <div style={{ flex: "2 1 14rem" }}>
        <Field label="URL" htmlFor={`social-url-${item.id}`} error={errors.url}>
          <input
            id={`social-url-${item.id}`}
            className="admin-input"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            aria-invalid={errors.url ? "true" : undefined}
          />
        </Field>
      </div>
      <label style={{ display: "flex", gap: "0.4rem", alignItems: "center", fontSize: "0.8rem", paddingBottom: "0.65rem" }}>
        <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
        Visible
      </label>
      <div style={{ display: "flex", gap: "0.35rem", paddingBottom: "0.2rem" }}>
        <button
          type="button"
          className="admin-btn admin-btn-primary admin-btn-sm"
          onClick={() => save.mutate()}
          disabled={!dirty || save.isPending}
        >
          {save.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}

export function SocialsEditor() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: SOCIALS_KEY, queryFn: () => listItems<SocialDTO>("/socials") });
  const reorder = useSmallReorder<SocialDTO>(SOCIALS_KEY, "socials", "Social");
  const [platform, setPlatform] = useState("");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [toDelete, setToDelete] = useState<SocialDTO | null>(null);

  const add = useMutation({
    mutationFn: () => createItem<SocialDTO>("/socials", { platform, label, url, visible: true }),
    onSuccess: () => {
      setPlatform("");
      setLabel("");
      setUrl("");
      setErrors({});
      toast("Social link added.");
      void qc.invalidateQueries({ queryKey: SOCIALS_KEY });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  const remove = useMutation({
    mutationFn: (item: SocialDTO) => deleteItem(`/socials/${item.id}`),
    onSuccess: (_data, item) => {
      setToDelete(null);
      toast(`Deleted “${item.label}”.`);
      void qc.invalidateQueries({ queryKey: SOCIALS_KEY });
    },
    onError: (error) => {
      setToDelete(null);
      toast(errorMessage(error), "error");
    },
  });

  return (
    <section className="admin-card admin-stack" style={{ padding: "1.25rem" }} aria-labelledby="socials-heading">
      <div>
        <h2 id="socials-heading" className="admin-eyebrow">
          Social links
        </h2>
        <p className="admin-subtitle">Shown in the footer. Hidden links stay saved but are not shown.</p>
      </div>
      {query.isPending ? (
        <LoadingBlock label="Loading social links" />
      ) : query.isError ? (
        <ErrorNotice message="Could not load social links." onRetry={() => void query.refetch()} />
      ) : (
        <SortableList
          label="Social links"
          items={query.data}
          onReorder={(ids) => reorder.mutate(ids)}
          render={(item, handle) => (
            <div className="admin-stack" style={{ gap: "0.5rem" }}>
              <SocialRow item={item} handle={handle} />
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger admin-btn-sm"
                  onClick={() => setToDelete(item)}
                  aria-label={`Delete social link ${item.label}`}
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        />
      )}

      <div className="admin-grid-2" style={{ alignItems: "end" }}>
        <Field label="Platform" htmlFor="new-social-platform" error={errors.platform} help="Icon name, for example github.">
          <input
            id="new-social-platform"
            className="admin-input"
            value={platform}
            onChange={(event) => setPlatform(event.target.value)}
            placeholder="github"
          />
        </Field>
        <Field label="Label" htmlFor="new-social-label" error={errors.label}>
          <input
            id="new-social-label"
            className="admin-input"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="GitHub"
          />
        </Field>
        <Field label="URL" htmlFor="new-social-url" error={errors.url}>
          <input
            id="new-social-url"
            className="admin-input"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://github.com/…"
          />
        </Field>
      </div>
      <div>
        <button
          type="button"
          className="admin-btn admin-btn-outline"
          onClick={() => add.mutate()}
          disabled={add.isPending}
        >
          {add.isPending ? "Adding…" : "Add social link"}
        </button>
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete social link?"
        message={toDelete ? `“${toDelete.label}” will be removed from the footer.` : ""}
        busy={remove.isPending}
        onConfirm={() => {
          if (toDelete) remove.mutate(toDelete);
        }}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Navigation items
// ---------------------------------------------------------------------------

const NAV_KEY = ["admin", "nav"] as const;

function NavRow({ item, handle }: { item: NavItemDTO; handle: ReactNode }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [label, setLabel] = useState(item.label);
  const [path, setPath] = useState(item.path);
  const [visible, setVisible] = useState(item.visible);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const dirty = label !== item.label || path !== item.path || visible !== item.visible;

  const save = useMutation({
    mutationFn: () => updateItem<NavItemDTO>(`/nav/${item.id}`, { label, path, visible }),
    onSuccess: () => {
      setErrors({});
      toast("Navigation item saved.");
      void qc.invalidateQueries({ queryKey: NAV_KEY });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  return (
    <div className="admin-list-row" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
      {handle}
      <div style={{ flex: "1 1 9rem" }}>
        <Field label="Label" htmlFor={`nav-label-${item.id}`} error={errors.label}>
          <input
            id={`nav-label-${item.id}`}
            className="admin-input"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            aria-invalid={errors.label ? "true" : undefined}
          />
        </Field>
      </div>
      <div style={{ flex: "1 1 9rem" }}>
        <Field label="Page" htmlFor={`nav-path-${item.id}`} error={errors.path}>
          <select
            id={`nav-path-${item.id}`}
            className="admin-select"
            value={path}
            onChange={(event) => setPath(event.target.value)}
          >
            {KNOWN_ROUTES.map((route) => (
              <option key={route} value={route}>
                {ROUTE_LABELS[route] ?? route} ({route})
              </option>
            ))}
          </select>
        </Field>
      </div>
      <label style={{ display: "flex", gap: "0.4rem", alignItems: "center", fontSize: "0.8rem", paddingBottom: "0.65rem" }}>
        <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
        Visible
      </label>
      <div style={{ paddingBottom: "0.2rem" }}>
        <button
          type="button"
          className="admin-btn admin-btn-primary admin-btn-sm"
          onClick={() => save.mutate()}
          disabled={!dirty || save.isPending}
        >
          {save.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}

export function NavEditor() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: NAV_KEY, queryFn: () => listItems<NavItemDTO>("/nav") });
  const reorder = useSmallReorder<NavItemDTO>(NAV_KEY, "nav", "Navigation");
  const [label, setLabel] = useState("");
  const [path, setPath] = useState<string>("/");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [toDelete, setToDelete] = useState<NavItemDTO | null>(null);

  const add = useMutation({
    mutationFn: () => createItem<NavItemDTO>("/nav", { label, path, visible: true }),
    onSuccess: () => {
      setLabel("");
      setPath("/");
      setErrors({});
      toast("Navigation item added.");
      void qc.invalidateQueries({ queryKey: NAV_KEY });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  const remove = useMutation({
    mutationFn: (item: NavItemDTO) => deleteItem(`/nav/${item.id}`),
    onSuccess: (_data, item) => {
      setToDelete(null);
      toast(`Deleted navigation item “${item.label}”.`);
      void qc.invalidateQueries({ queryKey: NAV_KEY });
    },
    onError: (error) => {
      setToDelete(null);
      toast(errorMessage(error), "error");
    },
  });

  return (
    <section className="admin-card admin-stack" style={{ padding: "1.25rem" }} aria-labelledby="nav-heading">
      <div>
        <h2 id="nav-heading" className="admin-eyebrow">
          Navigation menu
        </h2>
        <p className="admin-subtitle">Items in the top navigation bar, in order.</p>
      </div>
      {query.isPending ? (
        <LoadingBlock label="Loading navigation items" />
      ) : query.isError ? (
        <ErrorNotice message="Could not load navigation items." onRetry={() => void query.refetch()} />
      ) : (
        <SortableList
          label="Navigation items"
          items={query.data}
          onReorder={(ids) => reorder.mutate(ids)}
          render={(item, handle) => (
            <div className="admin-stack" style={{ gap: "0.5rem" }}>
              <NavRow item={item} handle={handle} />
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger admin-btn-sm"
                  onClick={() => setToDelete(item)}
                  aria-label={`Delete navigation item ${item.label}`}
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        />
      )}

      <div className="admin-grid-2" style={{ alignItems: "end" }}>
        <Field label="Label" htmlFor="new-nav-label" error={errors.label}>
          <input
            id="new-nav-label"
            className="admin-input"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Projects"
          />
        </Field>
        <Field label="Page" htmlFor="new-nav-path" error={errors.path}>
          <select id="new-nav-path" className="admin-select" value={path} onChange={(event) => setPath(event.target.value)}>
            {KNOWN_ROUTES.map((route) => (
              <option key={route} value={route}>
                {ROUTE_LABELS[route] ?? route} ({route})
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div>
        <button
          type="button"
          className="admin-btn admin-btn-outline"
          onClick={() => add.mutate()}
          disabled={add.isPending}
        >
          {add.isPending ? "Adding…" : "Add navigation item"}
        </button>
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete navigation item?"
        message={toDelete ? `“${toDelete.label}” will be removed from the navigation bar.` : ""}
        busy={remove.isPending}
        onConfirm={() => {
          if (toDelete) remove.mutate(toDelete);
        }}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Tech logos
// ---------------------------------------------------------------------------

const LOGOS_KEY = ["admin", "tech-logos"] as const;

function TechLogoRow({ item, handle }: { item: TechLogoDTO; handle: ReactNode }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [name, setName] = useState(item.name);
  const [imageUrl, setImageUrl] = useState(item.imageUrl);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const dirty = name !== item.name || imageUrl !== item.imageUrl;

  const save = useMutation({
    mutationFn: () => updateItem<TechLogoDTO>(`/tech-logos/${item.id}`, { name, imageUrl }),
    onSuccess: () => {
      setErrors({});
      toast("Tech logo saved.");
      void qc.invalidateQueries({ queryKey: LOGOS_KEY });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  return (
    <div className="admin-list-row" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
      {handle}
      <div style={{ flex: "1 1 9rem" }}>
        <Field label="Name" htmlFor={`logo-name-${item.id}`} error={errors.name}>
          <input
            id={`logo-name-${item.id}`}
            className="admin-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={errors.name ? "true" : undefined}
          />
        </Field>
      </div>
      <div style={{ flex: "2 1 16rem" }}>
        <ImagePicker
          id={`logo-image-${item.id}`}
          label="Logo image"
          value={imageUrl}
          onChange={setImageUrl}
          error={errors.imageUrl}
        />
      </div>
      <div style={{ paddingBottom: "0.2rem" }}>
        <button
          type="button"
          className="admin-btn admin-btn-primary admin-btn-sm"
          onClick={() => save.mutate()}
          disabled={!dirty || save.isPending}
        >
          {save.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}

export function TechLogosEditor() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: LOGOS_KEY, queryFn: () => listItems<TechLogoDTO>("/tech-logos") });
  const reorder = useSmallReorder<TechLogoDTO>(LOGOS_KEY, "tech-logos", "Tech logo");
  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [toDelete, setToDelete] = useState<TechLogoDTO | null>(null);

  const add = useMutation({
    mutationFn: () => createItem<TechLogoDTO>("/tech-logos", { name, imageUrl }),
    onSuccess: () => {
      setName("");
      setImageUrl("");
      setErrors({});
      toast("Tech logo added.");
      void qc.invalidateQueries({ queryKey: LOGOS_KEY });
    },
    onError: (error) => {
      setErrors(fieldErrors(error));
      toast(errorMessage(error), "error");
    },
  });

  const remove = useMutation({
    mutationFn: (item: TechLogoDTO) => deleteItem(`/tech-logos/${item.id}`),
    onSuccess: (_data, item) => {
      setToDelete(null);
      toast(`Deleted tech logo “${item.name}”.`);
      void qc.invalidateQueries({ queryKey: LOGOS_KEY });
    },
    onError: (error) => {
      setToDelete(null);
      toast(errorMessage(error), "error");
    },
  });

  return (
    <section className="admin-card admin-stack" style={{ padding: "1.25rem" }} aria-labelledby="logos-heading">
      <div>
        <h2 id="logos-heading" className="admin-eyebrow">
          Tech logo strip
        </h2>
        <p className="admin-subtitle">Logos shown in the “Technologies I work with” row on the home page.</p>
      </div>
      {query.isPending ? (
        <LoadingBlock label="Loading tech logos" />
      ) : query.isError ? (
        <ErrorNotice message="Could not load tech logos." onRetry={() => void query.refetch()} />
      ) : (
        <SortableList
          label="Tech logos"
          items={query.data}
          onReorder={(ids) => reorder.mutate(ids)}
          render={(item, handle) => (
            <div className="admin-stack" style={{ gap: "0.5rem" }}>
              <TechLogoRow item={item} handle={handle} />
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger admin-btn-sm"
                  onClick={() => setToDelete(item)}
                  aria-label={`Delete tech logo ${item.name}`}
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        />
      )}

      <div className="admin-grid-2" style={{ alignItems: "end" }}>
        <Field label="Name" htmlFor="new-logo-name" error={errors.name}>
          <input
            id="new-logo-name"
            className="admin-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="TypeScript"
          />
        </Field>
        <ImagePicker
          id="new-logo-image"
          label="Logo image"
          value={imageUrl}
          onChange={setImageUrl}
          error={errors.imageUrl}
          requiredPreview={false}
        />
      </div>
      <div>
        <button
          type="button"
          className="admin-btn admin-btn-outline"
          onClick={() => add.mutate()}
          disabled={add.isPending}
        >
          {add.isPending ? "Adding…" : "Add tech logo"}
        </button>
      </div>
      <Badge tone="teal">Tip: square logos look best in the strip.</Badge>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete tech logo?"
        message={toDelete ? `“${toDelete.name}” will be removed from the home page logo strip.` : ""}
        busy={remove.isPending}
        onConfirm={() => {
          if (toDelete) remove.mutate(toDelete);
        }}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
