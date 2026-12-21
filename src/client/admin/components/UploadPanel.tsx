import { useEffect, useRef, useState, type DragEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { MediaDTO } from "@shared/schemas";
import { errorMessage, uploadMediaWithProgress } from "@/admin/lib/adminApi";
import {
  MEDIA_MAX_BYTES,
  chooseUploadFile,
  formatBytes,
  optimiseImage,
  type OptimiseResult,
} from "@/admin/lib/optimise";
import { Field, useToast } from "@/admin/components/ui";

interface PendingUpload {
  result: OptimiseResult;
  previewUrl: string;
  alt: string;
  keepOriginal: boolean;
}

/**
 * Upload panel with the client-side optimiser.
 * Used by the media library and by every inline image picker.
 */
export default function UploadPanel({
  onUploaded,
  showAlt = true,
}: {
  onUploaded?: (item: MediaDTO) => void;
  showAlt?: boolean;
}) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingUpload | null>(null);
  const [optimising, setOptimising] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);

  // Revoke the preview URL when it changes or the panel unmounts.
  useEffect(() => {
    if (!pending) return;
    const url = pending.previewUrl;
    return () => URL.revokeObjectURL(url);
  }, [pending]);

  async function handleFile(file: File | undefined | null) {
    if (!file) return;
    setOptimising(true);
    try {
      const result = await optimiseImage(file);
      const previewUrl = URL.createObjectURL(result.optimisedFile);
      setPending({
        result,
        previewUrl,
        alt: "",
        keepOriginal: !result.optimised && result.originalBytes <= MEDIA_MAX_BYTES,
      });
      setProgress(0);
    } catch {
      toast("Could not read that image. Try another file.", "error");
    } finally {
      setOptimising(false);
    }
  }

  async function handleUpload() {
    if (!pending) return;
    setUploading(true);
    setProgress(0);
    try {
      const file = chooseUploadFile(pending.result, pending.keepOriginal);
      const response = await uploadMediaWithProgress(
        file,
        { alt: pending.alt, width: pending.result.width, height: pending.result.height },
        setProgress
      );
      toast(
        response.deduplicated
          ? "This image is already in the library. The existing copy was reused."
          : "Image uploaded."
      );
      void qc.invalidateQueries({ queryKey: ["admin", "media"] });
      void qc.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      onUploaded?.(response.item);
      setPending(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setUploading(false);
    }
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const result = pending?.result;
  const originalTooBig = result ? result.originalBytes > MEDIA_MAX_BYTES : false;
  const selectedBytes = result
    ? pending?.keepOriginal && !originalTooBig
      ? result.originalBytes
      : result.outputBytes
    : 0;
  const selectedTooBig = selectedBytes > MEDIA_MAX_BYTES;

  return (
    <div className="admin-stack">
      <div
        className={`admin-dropzone${dragOver ? " is-over" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <p style={{ marginBottom: "0.6rem" }}>
          Drop an image here, or choose one. Images are resized to 1600 px and converted to WebP in your browser
          before upload.
        </p>
        <input
          ref={inputRef}
          id="admin-upload-input"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml"
          className="admin-input"
          style={{ maxWidth: "18rem", margin: "0 auto" }}
          aria-label="Choose an image to upload"
          onChange={(event) => void handleFile(event.target.files?.[0])}
          disabled={uploading}
        />
        {optimising ? <p className="admin-help">Optimising image…</p> : null}
      </div>

      {pending && result ? (
        <div className="admin-card" style={{ padding: "1rem" }}>
          <div className="admin-grid-2">
            <img
              src={pending.previewUrl}
              alt={pending.alt || "Preview of the image to upload"}
              style={{ width: "100%", maxHeight: "12rem", objectFit: "contain", background: "#27272a", borderRadius: "0.75rem" }}
            />
            <div className="admin-stack" style={{ gap: "0.6rem" }}>
              <p style={{ fontSize: "0.85rem" }}>
                <strong>{pending.result.originalFile.name}</strong>
              </p>
              <p style={{ fontSize: "0.8rem", color: "rgb(250 250 250 / 0.65)" }}>
                {result.passthrough
                  ? `Kept as-is (${formatBytes(result.originalBytes)}). SVG and GIF files are not re-encoded.`
                  : `${formatBytes(result.originalBytes)} → ${formatBytes(result.outputBytes)}`}
                {result.width && result.height ? ` · ${result.width}×${result.height} px` : ""}
              </p>
              {!result.passthrough ? (
                <div>
                  <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontSize: "0.85rem" }}>
                    <input
                      type="checkbox"
                      checked={pending.keepOriginal && !originalTooBig}
                      disabled={originalTooBig || uploading}
                      onChange={(event) => setPending({ ...pending, keepOriginal: event.target.checked })}
                    />
                    Keep original file
                  </label>
                  {originalTooBig ? (
                    <p className="admin-help">Original is {formatBytes(result.originalBytes)}, over the 1.5 MB limit, so it must be optimised.</p>
                  ) : null}
                </div>
              ) : null}
              {showAlt ? (
                <Field label="Alt text" htmlFor="admin-upload-alt">
                  <input
                    id="admin-upload-alt"
                    className="admin-input"
                    value={pending.alt}
                    maxLength={300}
                    onChange={(event) => setPending({ ...pending, alt: event.target.value })}
                    placeholder="Describe the image for screen readers"
                    disabled={uploading}
                  />
                </Field>
              ) : null}
              {selectedTooBig ? (
                <p className="admin-field-error" role="alert">
                  This file is larger than 1.5 MB and cannot be uploaded. Keep the optimised version.
                </p>
              ) : null}
              {uploading ? (
                <div>
                  <div className="admin-progress" role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
                    <div className="admin-progress-bar" style={{ width: `${Math.round(progress * 100)}%` }} />
                  </div>
                  <p className="admin-help">Uploading… {Math.round(progress * 100)}%</p>
                </div>
              ) : null}
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-primary"
                  onClick={() => void handleUpload()}
                  disabled={uploading || selectedTooBig}
                >
                  {uploading ? "Uploading…" : "Upload image"}
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-outline"
                  onClick={() => setPending(null)}
                  disabled={uploading}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
