import { ApiRequestError, apiFetch } from "@/lib/api";
import type {
  ApiErrorDTO,
  ContentStatus,
  CvCertificationDTO,
  CvEducationDTO,
  CvExperienceDTO,
  CvSkillDTO,
  DashboardDTO,
  MeDTO,
  MediaDTO,
  MediaListDTO,
  NavItemDTO,
  PublicBlogPostDTO,
  PublicProjectDTO,
  PublicServiceDTO,
  PublicStoreItemDTO,
  SiteSettingsDTO,
  SocialDTO,
  TechLogoDTO,
} from "@shared/schemas";

/** Window event fired when an admin request returns 401. */
export const ADMIN_UNAUTHORIZED_EVENT = "admin:unauthorized";

export class AdminUnauthorizedError extends Error {
  constructor() {
    super("Your session has expired. Sign in again.");
    this.name = "AdminUnauthorizedError";
  }
}

/** Fetch an admin API path (prefixes /api/admin) and notify the shell on 401. */
export async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return await apiFetch<T>(`/api/admin${path}`, init);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT));
      throw error;
    }
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Admin record types (public DTO + admin-only fields)
// ---------------------------------------------------------------------------

export interface AdminProject extends PublicProjectDTO {
  status: ContentStatus;
  createdAt: number;
  updatedAt: number;
}

export interface AdminService extends PublicServiceDTO {
  status: ContentStatus;
  createdAt: number;
  updatedAt: number;
}

export interface AdminStoreItem extends PublicStoreItemDTO {
  status: ContentStatus;
  createdAt: number;
  updatedAt: number;
}

export interface AdminBlogPost extends PublicBlogPostDTO {
  status: ContentStatus;
  createdAt: number;
  updatedAt: number;
}

export interface CvDTO {
  education: CvEducationDTO[];
  experience: CvExperienceDTO[];
  certifications: CvCertificationDTO[];
  skills: CvSkillDTO[];
}

export interface CopyResponse {
  values: Record<string, string>;
  defaults: Record<string, string>;
}

export interface PagedItems<T> {
  items: T[];
}

export interface MediaUploadResponse {
  item: MediaDTO;
  deduplicated: boolean;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export function fetchMe(): Promise<MeDTO> {
  return apiFetch<MeDTO>("/api/auth/me");
}

export async function logout(): Promise<void> {
  await apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}

const NEXT_STORAGE_KEY = "admin:next";

/** Send the browser to GitHub OAuth; remembers the admin path to return to. */
export function loginWithGitHub(next?: string): void {
  if (next && next.startsWith("/admin") && next !== "/admin" && next !== "/admin/login") {
    try {
      sessionStorage.setItem(NEXT_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked; login still works, it just returns to /admin.
    }
  }
  window.location.assign("/api/auth/github/login");
}

export function takeReturnPath(): string | null {
  try {
    const value = sessionStorage.getItem(NEXT_STORAGE_KEY);
    if (value) sessionStorage.removeItem(NEXT_STORAGE_KEY);
    return value && value.startsWith("/admin") ? value : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Resource helpers
// ---------------------------------------------------------------------------

export async function listItems<T>(path: string): Promise<T[]> {
  const body = await adminFetch<PagedItems<T>>(path);
  return body.items;
}

export async function getItem<T>(path: string): Promise<T> {
  const body = await adminFetch<{ item: T }>(path);
  return body.item;
}

export async function createItem<T>(path: string, data: unknown): Promise<T> {
  const body = await adminFetch<{ item: T }>(path, { method: "POST", body: JSON.stringify(data) });
  return body.item;
}

export async function updateItem<T>(path: string, data: unknown): Promise<T> {
  const body = await adminFetch<{ item: T }>(path, { method: "PUT", body: JSON.stringify(data) });
  return body.item;
}

export async function deleteItem(path: string): Promise<void> {
  await adminFetch<{ ok: boolean }>(path, { method: "DELETE" });
}

export async function setItemStatus(path: string, status: ContentStatus): Promise<void> {
  await adminFetch<{ ok: boolean }>(path, { method: "PUT", body: JSON.stringify({ status }) });
}

export async function duplicateItem<T>(path: string): Promise<T> {
  const body = await adminFetch<{ item: T }>(path, { method: "POST" });
  return body.item;
}

export async function reorderItems(path: string, ids: number[]): Promise<void> {
  await adminFetch<{ ok: boolean }>(path, { method: "PUT", body: JSON.stringify({ ids }) });
}

// Settings / copy / dashboard / CV / media

export async function fetchSettings(): Promise<SiteSettingsDTO> {
  return getItem<SiteSettingsDTO>("/settings");
}

export async function saveSettings(data: SiteSettingsDTO): Promise<SiteSettingsDTO> {
  return updateItem<SiteSettingsDTO>("/settings", data);
}

export async function fetchCopy(): Promise<CopyResponse> {
  return adminFetch<CopyResponse>("/copy");
}

export async function saveCopy(values: Record<string, string>): Promise<void> {
  await adminFetch<{ ok: boolean }>("/copy", { method: "PUT", body: JSON.stringify({ values }) });
}

export async function fetchDashboard(): Promise<DashboardDTO> {
  return adminFetch<DashboardDTO>("/dashboard");
}

export async function fetchCv(): Promise<CvDTO> {
  return adminFetch<CvDTO>("/cv");
}

export async function fetchMedia(): Promise<MediaListDTO> {
  return adminFetch<MediaListDTO>("/media");
}

export async function uploadMedia(file: File, meta: { alt?: string; width?: number | null; height?: number | null } = {}): Promise<MediaUploadResponse> {
  const form = new FormData();
  form.append("file", file, file.name);
  if (meta.alt) form.append("alt", meta.alt);
  if (meta.width) form.append("width", String(meta.width));
  if (meta.height) form.append("height", String(meta.height));
  return adminFetch<MediaUploadResponse>("/media", { method: "POST", body: form });
}

export async function updateMediaAlt(id: string, alt: string): Promise<MediaDTO> {
  const body = await adminFetch<{ item: MediaDTO }>(`/media/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ alt }),
  });
  return body.item;
}

export async function deleteMedia(id: string): Promise<void> {
  await adminFetch<{ ok: boolean }>(`/media/${id}`, { method: "DELETE" });
}

/** Upload with progress events (XHR gives upload progress; fetch does not). */
export function uploadMediaWithProgress(
  file: File,
  meta: { alt?: string; width?: number | null; height?: number | null } = {},
  onProgress?: (fraction: number) => void
): Promise<MediaUploadResponse> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file, file.name);
    if (meta.alt) form.append("alt", meta.alt);
    if (meta.width) form.append("width", String(meta.width));
    if (meta.height) form.append("height", String(meta.height));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media");
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // Not JSON: keep null and use the status code fallback message.
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(1);
        resolve(body as MediaUploadResponse);
        return;
      }
      if (xhr.status === 401) window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT));
      reject(new ApiRequestError(xhr.status, body as ApiErrorDTO | null, `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () =>
      reject(new ApiRequestError(0, { error: "network_error", message: "Could not reach the server." }, "Network error"));
    xhr.send(form);
  });
}

/** Human-readable message for any thrown error. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong.";
}

/** Field-level validation errors from a failed API call. */
export function fieldErrors(error: unknown): Record<string, string[]> {
  if (error instanceof ApiRequestError && error.fields) return error.fields;
  return {};
}

export { ApiRequestError };
export type { MediaDTO, MediaListDTO, NavItemDTO, SocialDTO, TechLogoDTO, DashboardDTO };
