import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MediaDTO, MediaUsageDTO } from "@shared/schemas";
import {
  ApiRequestError,
  deleteMedia,
  errorMessage,
  fetchMedia,
  updateMediaAlt,
} from "@/admin/lib/adminApi";
import { formatBytes } from "@/admin/lib/optimise";
import {
  ConfirmDialog,
  ErrorNotice,
  Field,
  LoadingBlock,
  Modal,
  PageHeader,
  useToast,
} from "@/admin/components/ui";
import UploadPanel from "@/admin/components/UploadPanel";

interface InUseInfo {
  filename: string;
  message: string;
  references: MediaUsageDTO[];
}

export default function MediaPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["admin", "media"], queryFn: fetchMedia });
  const [toDelete, setToDelete] = useState<MediaDTO | null>(null);
  const [inUse, setInUse] = useState<InUseInfo | null>(null);

  const remove = useMutation<void, Error, MediaDTO>({
    mutationFn: (item) => deleteMedia(item.id),
    onSuccess: (_data, item) => {
      setToDelete(null);
      toast(`Deleted “${item.filename}”.`);
      void qc.invalidateQueries({ queryKey: ["admin", "media"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
    onError: (error, item) => {
      setToDelete(null);
      if (error instanceof ApiRequestError && error.code === "in_use") {
        setInUse({
          filename: item.filename,
          message: error.message,
          references: error.references ?? [],
        });
        return;
      }
      toast(errorMessage(error), "error");
    },
  });

  const data = query.data;
  const percent = data ? Math.min(100, Math.round((data.usedBytes / Math.max(1, data.quotaBytes)) * 100)) : 0;
  const barClass = percent >= 100 ? " is-full" : percent >= 80 ? " is-warn" : "";

  return (
    <div className="admin-stack">
      <PageHeader title="Media library" subtitle="Images stored in the site database and served from /media." />

      {data ? (
        <div className="admin-card" style={{ padding: "1.1rem" }}>
          <p style={{ fontSize: "0.9rem" }}>
            {formatBytes(data.usedBytes)} of {formatBytes(data.quotaBytes)} used ({percent}%)
          </p>
          <div
            className="admin-progress"
            style={{ marginTop: "0.6rem" }}
            role="progressbar"
            aria-label="Media storage used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div className={`admin-progress-bar${barClass}`} style={{ width: `${percent}%` }} />
          </div>
          {percent >= 80 ? (
            <p className="admin-help">
              {percent >= 100
                ? "The quota is full. Delete unused images before uploading more."
                : "Storage is over 80% of the soft quota. Consider deleting unused images."}
            </p>
          ) : null}
        </div>
      ) : null}

      <section className="admin-card admin-stack" style={{ padding: "1.25rem" }} aria-labelledby="media-upload-heading">
        <h2 id="media-upload-heading" className="admin-eyebrow">
          Upload an image
        </h2>
        <UploadPanel />
      </section>

      {query.isPending ? (
        <LoadingBlock label="Loading media library" />
      ) : query.isError ? (
        <ErrorNotice message="Could not load the media library." onRetry={() => void query.refetch()} />
      ) : data && data.items.length === 0 ? (
        <div className="admin-card" style={{ padding: "1.5rem" }}>
          <p className="admin-subtitle">No images yet. Upload one above.</p>
        </div>
      ) : data ? (
        <div className="admin-media-grid">
          {data.items.map((item) => (
            <MediaCard key={item.id} item={item} onDelete={() => setToDelete(item)} />
          ))}
        </div>
      ) : null}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this image?"
        message={
          toDelete
            ? `“${toDelete.filename}” will be removed from the library. If it is used anywhere on the site, the delete is refused.`
            : ""
        }
        busy={remove.isPending}
        onConfirm={() => {
          if (toDelete) remove.mutate(toDelete);
        }}
        onCancel={() => setToDelete(null)}
      />

      <Modal open={inUse !== null} onClose={() => setInUse(null)} title="Image is in use">
        {inUse ? (
          <div className="admin-stack">
            <p style={{ fontSize: "0.9rem", color: "rgb(250 250 250 / 0.75)" }}>{inUse.message}</p>
            <ul style={{ paddingLeft: "1.1rem", fontSize: "0.85rem", lineHeight: 1.7 }}>
              {inUse.references.map((ref, index) => (
                <li key={`${ref.entity}-${ref.id}-${ref.field}-${index}`}>
                  {ref.entity} “{ref.title}” (field: {ref.field})
                </li>
              ))}
            </ul>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" className="admin-btn admin-btn-primary" onClick={() => setInUse(null)}>
                Close
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function MediaCard({ item, onDelete }: { item: MediaDTO; onDelete: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [alt, setAlt] = useState(item.alt);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const dirty = alt !== item.alt;

  const saveAlt = useMutation<MediaDTO, Error, void>({
    mutationFn: () => updateMediaAlt(item.id, alt),
    onSuccess: () => {
      setErrors({});
      toast("Alt text saved.");
      void qc.invalidateQueries({ queryKey: ["admin", "media"] });
    },
    onError: (error) => {
      toast(errorMessage(error), "error");
    },
  });

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(item.url);
      toast("Image URL copied.");
    } catch {
      toast(item.url, "success");
    }
  }

  return (
    <article className="admin-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <img src={item.url} alt={item.alt || item.filename} className="admin-media-thumb" loading="lazy" />
      <div className="admin-stack" style={{ padding: "0.75rem", gap: "0.55rem" }}>
        <div>
          <p style={{ fontSize: "0.82rem", fontWeight: 500, overflowWrap: "anywhere" }}>{item.filename}</p>
          <p style={{ fontSize: "0.72rem", color: "rgb(250 250 250 / 0.68)" }}>
            {formatBytes(item.sizeBytes)}
            {item.width && item.height ? ` · ${item.width}×${item.height}` : ""} · {item.mime.replace("image/", "")}
          </p>
        </div>
        <Field label="Alt text" htmlFor={`media-alt-${item.id}`} error={errors.alt}>
          <input
            id={`media-alt-${item.id}`}
            className="admin-input"
            value={alt}
            maxLength={300}
            placeholder="Describe the image"
            onChange={(event) => setAlt(event.target.value)}
            aria-invalid={errors.alt ? "true" : undefined}
          />
        </Field>
        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className="admin-btn admin-btn-primary admin-btn-sm"
            onClick={() => saveAlt.mutate()}
            disabled={!dirty || saveAlt.isPending}
          >
            {saveAlt.isPending ? "Saving…" : "Save alt"}
          </button>
          <button type="button" className="admin-btn admin-btn-outline admin-btn-sm" onClick={() => void copyUrl()}>
            Copy URL
          </button>
          <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={onDelete}>
            Delete
          </button>
        </div>
        <a
          className="admin-btn admin-btn-ghost admin-btn-sm"
          href={item.url}
          target="_blank"
          rel="noreferrer"
          style={{ maxWidth: "max-content" }}
        >
          Open image
        </a>
      </div>
    </article>
  );
}
