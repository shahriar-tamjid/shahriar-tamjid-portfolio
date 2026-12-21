import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchMedia } from "@/admin/lib/adminApi";
import { formatBytes } from "@/admin/lib/optimise";
import { ErrorNotice, Field, LoadingBlock, Modal, useToast } from "@/admin/components/ui";
import UploadPanel from "@/admin/components/UploadPanel";

/**
 * Image picker: choose from the media library, upload a new image inline,
 * or type a local path / URL directly. Used by settings and collection editors.
 */
export default function ImagePicker({
  id,
  label,
  value,
  onChange,
  error,
  requiredPreview = true,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | string[];
  requiredPreview?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"library" | "upload">("library");
  const { toast } = useToast();
  const media = useQuery({ queryKey: ["admin", "media"], queryFn: fetchMedia, enabled: open });

  function select(url: string) {
    onChange(url);
    setOpen(false);
    toast("Image selected.");
  }

  return (
    <Field label={label} htmlFor={id} error={error}>
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start", flexWrap: "wrap" }}>
        {requiredPreview ? (
          <div
            style={{
              width: "7.5rem",
              height: "5rem",
              borderRadius: "0.75rem",
              overflow: "hidden",
              background: "#27272a",
              flex: "none",
            }}
          >
            {value ? (
              <img src={value} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <span style={{ display: "grid", placeItems: "center", height: "100%", fontSize: "0.7rem", color: "rgb(250 250 250 / 0.4)" }}>
                No image
              </span>
            )}
          </div>
        ) : null}
        <div style={{ flex: "1 1 12rem", minWidth: 0 }} className="admin-stack">
          <input
            id={id}
            className="admin-input"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="/media/… or https://…"
            aria-invalid={error ? "true" : undefined}
          />
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="admin-btn admin-btn-outline admin-btn-sm"
              onClick={() => {
                setTab("library");
                setOpen(true);
              }}
            >
              Choose image
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-outline admin-btn-sm"
              onClick={() => {
                setTab("upload");
                setOpen(true);
              }}
            >
              Upload new
            </button>
            {value ? (
              <button type="button" className="admin-btn admin-btn-ghost admin-btn-sm" onClick={() => onChange("")}>
                Clear
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={`Choose image — ${label}`} wide>
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
          <button
            type="button"
            className={`admin-btn admin-btn-sm ${tab === "library" ? "admin-btn-primary" : "admin-btn-outline"}`}
            onClick={() => setTab("library")}
          >
            Media library
          </button>
          <button
            type="button"
            className={`admin-btn admin-btn-sm ${tab === "upload" ? "admin-btn-primary" : "admin-btn-outline"}`}
            onClick={() => setTab("upload")}
          >
            Upload new
          </button>
        </div>

        {tab === "upload" ? (
          <UploadPanel onUploaded={(item) => select(`/media/${item.key}`)} />
        ) : media.isPending ? (
          <LoadingBlock label="Loading media library" />
        ) : media.isError ? (
          <ErrorNotice message="Could not load the media library." onRetry={() => void media.refetch()} />
        ) : media.data.items.length === 0 ? (
          <p className="admin-subtitle">No images yet. Use the Upload tab to add one.</p>
        ) : (
          <div className="admin-media-grid">
            {media.data.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => select(item.url)}
                style={{
                  border: "0",
                  padding: 0,
                  textAlign: "left",
                  background: "transparent",
                  cursor: "pointer",
                  borderRadius: "0.75rem",
                  overflow: "hidden",
                  boxShadow: "inset 0 0 0 1px rgb(250 250 250 / 0.08)",
                  color: "inherit",
                }}
              >
                <img src={item.url} alt={item.alt || item.filename} className="admin-media-thumb" loading="lazy" />
                <div style={{ padding: "0.5rem 0.6rem", fontSize: "0.72rem", color: "rgb(250 250 250 / 0.65)" }}>
                  <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.filename}</div>
                  <div>{formatBytes(item.sizeBytes)}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </Field>
  );
}
