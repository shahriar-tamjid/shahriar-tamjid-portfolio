import { MEDIA_MAX_BYTES, MEDIA_QUOTA_BYTES, type MediaDTO, type MediaUsageDTO } from "@shared/schemas";

/** Extension per allowed image type. */
export const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  for (let i = 0; i < signature.length; i++) {
    if (bytes[offset + i] !== signature[i]) return false;
  }
  return true;
}

/**
 * Detect the real image type from the file's magic bytes.
 * The browser-provided Content-Type is never trusted on its own.
 */
export function sniffImageMime(bytes: Uint8Array): string | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) || startsWith(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])) {
    return "image/gif";
  }
  // WEBP: "RIFF" .... "WEBP"
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes.length >= 12 &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  // AVIF: .... "ftyp" followed by "avif" / "avis"
  if (
    bytes.length >= 12 &&
    startsWith(bytes, [0x66, 0x74, 0x79, 0x70], 4) &&
    (startsWith(bytes, [0x61, 0x76, 0x69, 0x66], 8) || startsWith(bytes, [0x61, 0x76, 0x69, 0x73], 8))
  ) {
    return "image/avif";
  }
  // SVG is text: allow a BOM, whitespace, XML declaration, comments or DOCTYPE before <svg.
  const head = new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(0, 1024)).trimStart();
  if (head.startsWith("<")) {
    const withoutBom = head.replace(/^\uFEFF/, "");
    if (/^(<\?xml[\s\S]*?\?>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(withoutBom)) {
      return "image/svg+xml";
    }
  }
  return null;
}

/** Encode bytes as base64 (chunked to avoid call-stack limits). */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** Decode base64 back to bytes. */
export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function sha256BytesHex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as unknown as BufferSource);
  return toHex(new Uint8Array(digest));
}

/** Sanitise a filename for use in a media key. */
export function sanitiseFilename(filename: string, mime: string): string {
  const base = filename
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const ext = MIME_EXTENSIONS[mime] ?? "bin";
  return `${base || "image"}.${ext}`;
}

export const MAX_UPLOAD_BYTES = MEDIA_MAX_BYTES;
export const QUOTA_BYTES = MEDIA_QUOTA_BYTES;

export async function getMediaUsage(d1: D1Database): Promise<{ usedBytes: number; count: number }> {
  const row = await d1
    .prepare("SELECT COALESCE(SUM(size_bytes), 0) AS used, COUNT(*) AS n FROM media")
    .first<{ used: number; n: number }>();
  return { usedBytes: row?.used ?? 0, count: row?.n ?? 0 };
}

export type MediaRow = {
  id: string;
  key: string;
  filename: string;
  mime: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  sha256: string;
  created_at: number;
};

export function toMediaDTO(row: MediaRow): MediaDTO {
  return {
    id: row.id,
    key: row.key,
    filename: row.filename,
    mime: row.mime,
    sizeBytes: row.size_bytes,
    width: row.width,
    height: row.height,
    alt: row.alt,
    url: `/media/${row.key}`,
    createdAt: row.created_at,
  };
}

/** Find every content location that references an image URL. */
export async function findMediaReferences(d1: D1Database, url: string): Promise<MediaUsageDTO[]> {
  const refs: MediaUsageDTO[] = [];
  const checks: Array<{ sql: string; entity: string; field: string; bind?: string }> = [
    { sql: "SELECT id, name AS title FROM site_settings WHERE hero_image = ?1", entity: "settings", field: "heroImage" },
    { sql: "SELECT id, name AS title FROM site_settings WHERE navbar_image = ?1", entity: "settings", field: "navbarImage" },
    { sql: "SELECT id, title FROM projects WHERE image = ?1", entity: "projects", field: "image" },
    { sql: "SELECT id, title FROM store_items WHERE image = ?1", entity: "store_items", field: "image" },
    { sql: "SELECT id, title FROM blog_posts WHERE image = ?1", entity: "blog_posts", field: "image" },
    { sql: "SELECT id, name AS title FROM tech_logos WHERE image_url = ?1", entity: "tech_logos", field: "imageUrl" },
  ];
  for (const check of checks) {
    const result = await d1.prepare(check.sql).bind(url).all<{ id: number | string; title: string }>();
    for (const row of result.results ?? []) {
      refs.push({ entity: check.entity, id: row.id, title: row.title, field: check.field });
    }
  }
  return refs;
}
