import { Hono, type Context } from "hono";
import type { AppEnv } from "../../env";
import { requireAdmin } from "../../middleware/auth";
import { csrfProtection } from "../../middleware/csrf";
import { jsonBody, parseId } from "../../middleware/validate";
import {
  applyOrder,
  compactPositions,
  countRows,
  nextPosition,
  recentAudit,
  writeAudit,
} from "../../services/audit";
import { purgeBootstrapCache } from "../../services/cache";
import { parseStringArray } from "../../services/content";
import { uniqueSlug } from "../../services/slug";
import {
  bytesToBase64,
  findMediaReferences,
  getMediaUsage,
  sanitiseFilename,
  sha256BytesHex,
  sniffImageMime,
  toMediaDTO,
  MAX_UPLOAD_BYTES,
  QUOTA_BYTES,
  type MediaRow,
} from "../../services/media";
import {
  blogPostInputSchema,
  cvCertificationInputSchema,
  cvEducationInputSchema,
  cvExperienceInputSchema,
  cvSkillInputSchema,
  mediaAltSchema,
  MEDIA_QUOTA_BYTES,
  navItemInputSchema,
  pageCopyUpdateSchema,
  projectInputSchema,
  reorderInputSchema,
  serviceInputSchema,
  siteSettingsInputSchema,
  socialInputSchema,
  statusInputSchema,
  storeItemInputSchema,
  techLogoInputSchema,
  type ApiErrorDTO,
  type DashboardDTO,
  type MediaDTO,
  type MediaListDTO,
} from "@shared/schemas";
import { PAGE_COPY_DEFAULTS } from "@shared/copy-defaults";

export const adminRoutes = new Hono<AppEnv>();

// Every admin route needs a valid session; mutations also need a matching Origin.
adminRoutes.use("*", requireAdmin);
adminRoutes.use("*", csrfProtection);

const badRequest = (c: Context<AppEnv>, error: string, message: string) =>
  c.json({ error, message } satisfies ApiErrorDTO, 400);

async function purge(c: { req: { url: string } }): Promise<void> {
  await purgeBootstrapCache(c.req.url);
}

function audit(c: { env: AppEnv["Bindings"]; var: { adminUser?: { githubId: string } } }, action: string, entity: string, entityId?: string | number | null) {
  return writeAudit(c.env.DB, { action, entity, entityId, githubId: c.var.adminUser?.githubId ?? null });
}

// ---------------------------------------------------------------------------
// Site settings
// ---------------------------------------------------------------------------

type SettingsRow = {
  id: number;
  name: string;
  first_name: string;
  role: string;
  tagline: string;
  bio: string;
  email: string;
  availability_status: string;
  hero_image: string;
  navbar_image: string;
  meta_title: string;
  meta_description: string;
};

function settingsFromRow(row: SettingsRow) {
  return {
    name: row.name,
    firstName: row.first_name,
    role: row.role,
    tagline: row.tagline,
    bio: row.bio,
    email: row.email,
    availabilityStatus: row.availability_status,
    heroImage: row.hero_image,
    navbarImage: row.navbar_image,
    metaTitle: row.meta_title,
    metaDescription: row.meta_description,
  };
}

adminRoutes.get("/settings", async (c) => {
  const row = await c.env.DB.prepare("SELECT * FROM site_settings WHERE id = 1").first<SettingsRow>();
  if (!row) return c.json<ApiErrorDTO>({ error: "not_found", message: "Settings are not seeded." }, 404);
  return c.json({ item: settingsFromRow(row) });
});

adminRoutes.put("/settings", jsonBody(siteSettingsInputSchema), async (c) => {
  const input = c.req.valid("json");
  await c.env.DB.prepare(
    `UPDATE site_settings SET name = ?, first_name = ?, role = ?, tagline = ?, bio = ?, email = ?,
      availability_status = ?, hero_image = ?, navbar_image = ?, meta_title = ?, meta_description = ?, updated_at = ?
      WHERE id = 1`
  )
    .bind(
      input.name,
      input.firstName,
      input.role,
      input.tagline,
      input.bio,
      input.email,
      input.availabilityStatus,
      input.heroImage,
      input.navbarImage,
      input.metaTitle,
      input.metaDescription,
      Date.now()
    )
    .run();
  await audit(c, "update", "site_settings", 1);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM site_settings WHERE id = 1").first<SettingsRow>();
  return c.json({ item: row ? settingsFromRow(row) : null });
});

// ---------------------------------------------------------------------------
// Page copy
// ---------------------------------------------------------------------------

adminRoutes.get("/copy", async (c) => {
  const rows = await c.env.DB.prepare("SELECT key, value FROM page_copy").all<{ key: string; value: string }>();
  const values: Record<string, string> = {};
  for (const row of rows.results ?? []) values[row.key] = row.value;
  return c.json({ values, defaults: PAGE_COPY_DEFAULTS });
});

adminRoutes.put("/copy", jsonBody(pageCopyUpdateSchema), async (c) => {
  const { values } = c.req.valid("json");
  const entries = Object.entries(values).filter(([key]) => Object.prototype.hasOwnProperty.call(PAGE_COPY_DEFAULTS, key));
  if (entries.length === 0) return badRequest(c, "validation_failed", "No known page copy keys were provided.");

  const now = Date.now();
  const statements = entries.map(([key, value]) =>
    c.env.DB.prepare(
      "INSERT INTO page_copy (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
    ).bind(key, value, now)
  );
  await c.env.DB.batch(statements);
  await audit(c, "update", "page_copy", entries.map(([key]) => key).join(","));
  await purge(c);
  return c.json({ ok: true, updated: entries.length });
});

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

adminRoutes.get("/dashboard", async (c) => {
  const d1 = c.env.DB;
  const [projects, services, storeItems, blogPosts] = await Promise.all([
    countRows(d1, "projects"),
    countRows(d1, "services"),
    countRows(d1, "store_items"),
    countRows(d1, "blog_posts"),
  ]);
  const [draftProjects, draftServices, draftStore, draftBlog] = await Promise.all([
    countRows(d1, "projects", "status = 'draft'"),
    countRows(d1, "services", "status = 'draft'"),
    countRows(d1, "store_items", "status = 'draft'"),
    countRows(d1, "blog_posts", "status = 'draft'"),
  ]);
  const media = await getMediaUsage(d1);
  const body: DashboardDTO = {
    counts: { projects, services, storeItems, blogPosts },
    drafts: { projects: draftProjects, services: draftServices, storeItems: draftStore, blogPosts: draftBlog },
    recentAudit: await recentAudit(d1, 10),
    media: { usedBytes: media.usedBytes, quotaBytes: MEDIA_QUOTA_BYTES, count: media.count },
  };
  return c.json(body);
});

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

type ProjectRow = {
  id: number;
  slug: string;
  title: string;
  description: string;
  image: string;
  badge: string | null;
  details: string;
  stack: string;
  live_url: string | null;
  status: "draft" | "published";
  position: number;
  created_at: number;
  updated_at: number;
};

function mapProject(row: ProjectRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    image: row.image,
    badge: row.badge,
    details: parseStringArray(row.details),
    stack: parseStringArray(row.stack),
    liveUrl: row.live_url,
    status: row.status,
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

adminRoutes.get("/projects", async (c) => {
  const rows = await c.env.DB.prepare("SELECT * FROM projects ORDER BY position ASC, id ASC").all<ProjectRow>();
  return c.json({ items: (rows.results ?? []).map(mapProject) });
});

adminRoutes.put("/projects/reorder", jsonBody(reorderInputSchema), async (c) => {
  try {
    await applyOrder(c.env.DB, "projects", c.req.valid("json").ids);
  } catch {
    return c.json<ApiErrorDTO>({ error: "reorder_failed", message: "The order list does not match the current items." }, 400);
  }
  await audit(c, "reorder", "projects");
  await purge(c);
  return c.json({ ok: true });
});

adminRoutes.get("/projects/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Project not found." }, 404);
  const row = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(id).first<ProjectRow>();
  if (!row) return c.json<ApiErrorDTO>({ error: "not_found", message: "Project not found." }, 404);
  return c.json({ item: mapProject(row) });
});

adminRoutes.post("/projects", jsonBody(projectInputSchema), async (c) => {
  const input = c.req.valid("json");
  const slug = await uniqueSlug(c.env.DB, "projects", input.slug ?? input.title);
  const position = await nextPosition(c.env.DB, "projects");
  const now = Date.now();
  const result = await c.env.DB.prepare(
    `INSERT INTO projects (slug, title, description, image, badge, details, stack, live_url, status, position, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      slug,
      input.title,
      input.description,
      input.image,
      input.badge ?? null,
      JSON.stringify(input.details),
      JSON.stringify(input.stack),
      input.liveUrl ?? null,
      input.status,
      position,
      now,
      now
    )
    .run();
  const id = Number(result.meta.last_row_id);
  await audit(c, "create", "projects", id);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(id).first<ProjectRow>();
  return c.json({ item: row ? mapProject(row) : null }, 201);
});

adminRoutes.put("/projects/:id", jsonBody(projectInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Project not found." }, 404);
  const existing = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(id).first<ProjectRow>();
  if (!existing) return c.json<ApiErrorDTO>({ error: "not_found", message: "Project not found." }, 404);
  const input = c.req.valid("json");
  const desiredSlug = input.slug ?? existing.slug;
  const slug = desiredSlug === existing.slug ? existing.slug : await uniqueSlug(c.env.DB, "projects", desiredSlug, id);
  await c.env.DB.prepare(
    `UPDATE projects SET slug = ?, title = ?, description = ?, image = ?, badge = ?, details = ?, stack = ?, live_url = ?, status = ?, updated_at = ? WHERE id = ?`
  )
    .bind(
      slug,
      input.title,
      input.description,
      input.image,
      input.badge ?? null,
      JSON.stringify(input.details),
      JSON.stringify(input.stack),
      input.liveUrl ?? null,
      input.status,
      Date.now(),
      id
    )
    .run();
  await audit(c, "update", "projects", id);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(id).first<ProjectRow>();
  return c.json({ item: row ? mapProject(row) : null });
});

adminRoutes.put("/projects/:id/status", jsonBody(statusInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Project not found." }, 404);
  const { status } = c.req.valid("json");
  const result = await c.env.DB.prepare("UPDATE projects SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status, Date.now(), id)
    .run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Project not found." }, 404);
  await audit(c, status === "published" ? "publish" : "unpublish", "projects", id);
  await purge(c);
  return c.json({ ok: true, status });
});

adminRoutes.post("/projects/:id/duplicate", async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Project not found." }, 404);
  const existing = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(id).first<ProjectRow>();
  if (!existing) return c.json<ApiErrorDTO>({ error: "not_found", message: "Project not found." }, 404);
  const slug = await uniqueSlug(c.env.DB, "projects", `${existing.slug}-copy`);
  const position = await nextPosition(c.env.DB, "projects");
  const now = Date.now();
  const result = await c.env.DB.prepare(
    `INSERT INTO projects (slug, title, description, image, badge, details, stack, live_url, status, position, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`
  )
    .bind(
      slug,
      `${existing.title} (copy)`,
      existing.description,
      existing.image,
      existing.badge,
      existing.details,
      existing.stack,
      existing.live_url,
      position,
      now,
      now
    )
    .run();
  const newId = Number(result.meta.last_row_id);
  await audit(c, "duplicate", "projects", newId);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(newId).first<ProjectRow>();
  return c.json({ item: row ? mapProject(row) : null }, 201);
});

adminRoutes.delete("/projects/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Project not found." }, 404);
  const result = await c.env.DB.prepare("DELETE FROM projects WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Project not found." }, 404);
  await compactPositions(c.env.DB, "projects");
  await audit(c, "delete", "projects", id);
  await purge(c);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------

type ServiceRow = {
  id: number;
  title: string;
  description: string;
  badge: string | null;
  icon: string;
  status: "draft" | "published";
  position: number;
  created_at: number;
  updated_at: number;
};

function mapService(row: ServiceRow) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    badge: row.badge,
    icon: row.icon,
    status: row.status,
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

adminRoutes.get("/services", async (c) => {
  const rows = await c.env.DB.prepare("SELECT * FROM services ORDER BY position ASC, id ASC").all<ServiceRow>();
  return c.json({ items: (rows.results ?? []).map(mapService) });
});

adminRoutes.put("/services/reorder", jsonBody(reorderInputSchema), async (c) => {
  try {
    await applyOrder(c.env.DB, "services", c.req.valid("json").ids);
  } catch {
    return c.json<ApiErrorDTO>({ error: "reorder_failed", message: "The order list does not match the current items." }, 400);
  }
  await audit(c, "reorder", "services");
  await purge(c);
  return c.json({ ok: true });
});

adminRoutes.get("/services/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  const row = id ? await c.env.DB.prepare("SELECT * FROM services WHERE id = ?").bind(id).first<ServiceRow>() : null;
  if (!row) return c.json<ApiErrorDTO>({ error: "not_found", message: "Service not found." }, 404);
  return c.json({ item: mapService(row) });
});

adminRoutes.post("/services", jsonBody(serviceInputSchema), async (c) => {
  const input = c.req.valid("json");
  const position = await nextPosition(c.env.DB, "services");
  const now = Date.now();
  const result = await c.env.DB.prepare(
    `INSERT INTO services (title, description, badge, icon, status, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(input.title, input.description, input.badge ?? null, input.icon, input.status, position, now, now)
    .run();
  const id = Number(result.meta.last_row_id);
  await audit(c, "create", "services", id);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM services WHERE id = ?").bind(id).first<ServiceRow>();
  return c.json({ item: row ? mapService(row) : null }, 201);
});

adminRoutes.put("/services/:id", jsonBody(serviceInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Service not found." }, 404);
  const input = c.req.valid("json");
  const result = await c.env.DB.prepare(
    `UPDATE services SET title = ?, description = ?, badge = ?, icon = ?, status = ?, updated_at = ? WHERE id = ?`
  )
    .bind(input.title, input.description, input.badge ?? null, input.icon, input.status, Date.now(), id)
    .run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Service not found." }, 404);
  await audit(c, "update", "services", id);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM services WHERE id = ?").bind(id).first<ServiceRow>();
  return c.json({ item: row ? mapService(row) : null });
});

adminRoutes.put("/services/:id/status", jsonBody(statusInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Service not found." }, 404);
  const { status } = c.req.valid("json");
  const result = await c.env.DB.prepare("UPDATE services SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status, Date.now(), id)
    .run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Service not found." }, 404);
  await audit(c, status === "published" ? "publish" : "unpublish", "services", id);
  await purge(c);
  return c.json({ ok: true, status });
});

adminRoutes.post("/services/:id/duplicate", async (c) => {
  const id = parseId(c.req.param("id"));
  const existing = id ? await c.env.DB.prepare("SELECT * FROM services WHERE id = ?").bind(id).first<ServiceRow>() : null;
  if (!existing) return c.json<ApiErrorDTO>({ error: "not_found", message: "Service not found." }, 404);
  const position = await nextPosition(c.env.DB, "services");
  const now = Date.now();
  const result = await c.env.DB.prepare(
    `INSERT INTO services (title, description, badge, icon, status, position, created_at, updated_at) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?)`
  )
    .bind(`${existing.title} (copy)`, existing.description, existing.badge, existing.icon, position, now, now)
    .run();
  const newId = Number(result.meta.last_row_id);
  await audit(c, "duplicate", "services", newId);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM services WHERE id = ?").bind(newId).first<ServiceRow>();
  return c.json({ item: row ? mapService(row) : null }, 201);
});

adminRoutes.delete("/services/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Service not found." }, 404);
  const result = await c.env.DB.prepare("DELETE FROM services WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Service not found." }, 404);
  await compactPositions(c.env.DB, "services");
  await audit(c, "delete", "services", id);
  await purge(c);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Store items
// ---------------------------------------------------------------------------

type StoreRow = {
  id: number;
  slug: string;
  title: string;
  description: string;
  price: string;
  old_price: string;
  image: string;
  badge: string | null;
  affiliate_url: string;
  status: "draft" | "published";
  position: number;
  created_at: number;
  updated_at: number;
};

function mapStoreItem(row: StoreRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    price: row.price,
    oldPrice: row.old_price,
    image: row.image,
    badge: row.badge,
    affiliateUrl: row.affiliate_url,
    status: row.status,
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

adminRoutes.get("/store", async (c) => {
  const rows = await c.env.DB.prepare("SELECT * FROM store_items ORDER BY position ASC, id ASC").all<StoreRow>();
  return c.json({ items: (rows.results ?? []).map(mapStoreItem) });
});

adminRoutes.put("/store/reorder", jsonBody(reorderInputSchema), async (c) => {
  try {
    await applyOrder(c.env.DB, "store_items", c.req.valid("json").ids);
  } catch {
    return c.json<ApiErrorDTO>({ error: "reorder_failed", message: "The order list does not match the current items." }, 400);
  }
  await audit(c, "reorder", "store_items");
  await purge(c);
  return c.json({ ok: true });
});

adminRoutes.get("/store/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  const row = id ? await c.env.DB.prepare("SELECT * FROM store_items WHERE id = ?").bind(id).first<StoreRow>() : null;
  if (!row) return c.json<ApiErrorDTO>({ error: "not_found", message: "Store item not found." }, 404);
  return c.json({ item: mapStoreItem(row) });
});

adminRoutes.post("/store", jsonBody(storeItemInputSchema), async (c) => {
  const input = c.req.valid("json");
  const slug = await uniqueSlug(c.env.DB, "store_items", input.slug ?? input.title);
  const position = await nextPosition(c.env.DB, "store_items");
  const now = Date.now();
  const result = await c.env.DB.prepare(
    `INSERT INTO store_items (slug, title, description, price, old_price, image, badge, affiliate_url, status, position, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      slug,
      input.title,
      input.description,
      input.price,
      input.oldPrice,
      input.image,
      input.badge ?? null,
      input.affiliateUrl,
      input.status,
      position,
      now,
      now
    )
    .run();
  const id = Number(result.meta.last_row_id);
  await audit(c, "create", "store_items", id);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM store_items WHERE id = ?").bind(id).first<StoreRow>();
  return c.json({ item: row ? mapStoreItem(row) : null }, 201);
});

adminRoutes.put("/store/:id", jsonBody(storeItemInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  const existing = id ? await c.env.DB.prepare("SELECT * FROM store_items WHERE id = ?").bind(id).first<StoreRow>() : null;
  if (!id || !existing) return c.json<ApiErrorDTO>({ error: "not_found", message: "Store item not found." }, 404);
  const input = c.req.valid("json");
  const desiredSlug = input.slug ?? existing.slug;
  const slug = desiredSlug === existing.slug ? existing.slug : await uniqueSlug(c.env.DB, "store_items", desiredSlug, id);
  await c.env.DB.prepare(
    `UPDATE store_items SET slug = ?, title = ?, description = ?, price = ?, old_price = ?, image = ?, badge = ?, affiliate_url = ?, status = ?, updated_at = ? WHERE id = ?`
  )
    .bind(
      slug,
      input.title,
      input.description,
      input.price,
      input.oldPrice,
      input.image,
      input.badge ?? null,
      input.affiliateUrl,
      input.status,
      Date.now(),
      id
    )
    .run();
  await audit(c, "update", "store_items", id);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM store_items WHERE id = ?").bind(id).first<StoreRow>();
  return c.json({ item: row ? mapStoreItem(row) : null });
});

adminRoutes.put("/store/:id/status", jsonBody(statusInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Store item not found." }, 404);
  const { status } = c.req.valid("json");
  const result = await c.env.DB.prepare("UPDATE store_items SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status, Date.now(), id)
    .run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Store item not found." }, 404);
  await audit(c, status === "published" ? "publish" : "unpublish", "store_items", id);
  await purge(c);
  return c.json({ ok: true, status });
});

adminRoutes.post("/store/:id/duplicate", async (c) => {
  const id = parseId(c.req.param("id"));
  const existing = id ? await c.env.DB.prepare("SELECT * FROM store_items WHERE id = ?").bind(id).first<StoreRow>() : null;
  if (!existing) return c.json<ApiErrorDTO>({ error: "not_found", message: "Store item not found." }, 404);
  const slug = await uniqueSlug(c.env.DB, "store_items", `${existing.slug}-copy`);
  const position = await nextPosition(c.env.DB, "store_items");
  const now = Date.now();
  const result = await c.env.DB.prepare(
    `INSERT INTO store_items (slug, title, description, price, old_price, image, badge, affiliate_url, status, position, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`
  )
    .bind(
      slug,
      `${existing.title} (copy)`,
      existing.description,
      existing.price,
      existing.old_price,
      existing.image,
      existing.badge,
      existing.affiliate_url,
      position,
      now,
      now
    )
    .run();
  const newId = Number(result.meta.last_row_id);
  await audit(c, "duplicate", "store_items", newId);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM store_items WHERE id = ?").bind(newId).first<StoreRow>();
  return c.json({ item: row ? mapStoreItem(row) : null }, 201);
});

adminRoutes.delete("/store/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Store item not found." }, 404);
  const result = await c.env.DB.prepare("DELETE FROM store_items WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Store item not found." }, 404);
  await compactPositions(c.env.DB, "store_items");
  await audit(c, "delete", "store_items", id);
  await purge(c);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Blog posts
// ---------------------------------------------------------------------------

type BlogRow = {
  id: number;
  slug: string;
  title: string;
  description: string;
  published_on: string;
  image: string;
  tag: string | null;
  badge: string | null;
  content: string;
  status: "draft" | "published";
  position: number;
  created_at: number;
  updated_at: number;
};

function mapBlogPost(row: BlogRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    publishedOn: row.published_on,
    image: row.image,
    tag: row.tag,
    badge: row.badge,
    content: parseStringArray(row.content),
    status: row.status,
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

adminRoutes.get("/blog", async (c) => {
  const rows = await c.env.DB.prepare("SELECT * FROM blog_posts ORDER BY position ASC, id ASC").all<BlogRow>();
  return c.json({ items: (rows.results ?? []).map(mapBlogPost) });
});

adminRoutes.put("/blog/reorder", jsonBody(reorderInputSchema), async (c) => {
  try {
    await applyOrder(c.env.DB, "blog_posts", c.req.valid("json").ids);
  } catch {
    return c.json<ApiErrorDTO>({ error: "reorder_failed", message: "The order list does not match the current items." }, 400);
  }
  await audit(c, "reorder", "blog_posts");
  await purge(c);
  return c.json({ ok: true });
});

adminRoutes.get("/blog/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  const row = id ? await c.env.DB.prepare("SELECT * FROM blog_posts WHERE id = ?").bind(id).first<BlogRow>() : null;
  if (!row) return c.json<ApiErrorDTO>({ error: "not_found", message: "Blog post not found." }, 404);
  return c.json({ item: mapBlogPost(row) });
});

adminRoutes.post("/blog", jsonBody(blogPostInputSchema), async (c) => {
  const input = c.req.valid("json");
  const slug = await uniqueSlug(c.env.DB, "blog_posts", input.slug ?? input.title);
  const position = await nextPosition(c.env.DB, "blog_posts");
  const now = Date.now();
  const result = await c.env.DB.prepare(
    `INSERT INTO blog_posts (slug, title, description, published_on, image, tag, badge, content, status, position, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      slug,
      input.title,
      input.description,
      input.publishedOn,
      input.image,
      input.tag ?? null,
      input.badge ?? null,
      JSON.stringify(input.content),
      input.status,
      position,
      now,
      now
    )
    .run();
  const id = Number(result.meta.last_row_id);
  await audit(c, "create", "blog_posts", id);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM blog_posts WHERE id = ?").bind(id).first<BlogRow>();
  return c.json({ item: row ? mapBlogPost(row) : null }, 201);
});

adminRoutes.put("/blog/:id", jsonBody(blogPostInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  const existing = id ? await c.env.DB.prepare("SELECT * FROM blog_posts WHERE id = ?").bind(id).first<BlogRow>() : null;
  if (!id || !existing) return c.json<ApiErrorDTO>({ error: "not_found", message: "Blog post not found." }, 404);
  const input = c.req.valid("json");
  const desiredSlug = input.slug ?? existing.slug;
  const slug = desiredSlug === existing.slug ? existing.slug : await uniqueSlug(c.env.DB, "blog_posts", desiredSlug, id);
  await c.env.DB.prepare(
    `UPDATE blog_posts SET slug = ?, title = ?, description = ?, published_on = ?, image = ?, tag = ?, badge = ?, content = ?, status = ?, updated_at = ? WHERE id = ?`
  )
    .bind(
      slug,
      input.title,
      input.description,
      input.publishedOn,
      input.image,
      input.tag ?? null,
      input.badge ?? null,
      JSON.stringify(input.content),
      input.status,
      Date.now(),
      id
    )
    .run();
  await audit(c, "update", "blog_posts", id);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM blog_posts WHERE id = ?").bind(id).first<BlogRow>();
  return c.json({ item: row ? mapBlogPost(row) : null });
});

adminRoutes.put("/blog/:id/status", jsonBody(statusInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Blog post not found." }, 404);
  const { status } = c.req.valid("json");
  const result = await c.env.DB.prepare("UPDATE blog_posts SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status, Date.now(), id)
    .run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Blog post not found." }, 404);
  await audit(c, status === "published" ? "publish" : "unpublish", "blog_posts", id);
  await purge(c);
  return c.json({ ok: true, status });
});

adminRoutes.post("/blog/:id/duplicate", async (c) => {
  const id = parseId(c.req.param("id"));
  const existing = id ? await c.env.DB.prepare("SELECT * FROM blog_posts WHERE id = ?").bind(id).first<BlogRow>() : null;
  if (!existing) return c.json<ApiErrorDTO>({ error: "not_found", message: "Blog post not found." }, 404);
  const slug = await uniqueSlug(c.env.DB, "blog_posts", `${existing.slug}-copy`);
  const position = await nextPosition(c.env.DB, "blog_posts");
  const now = Date.now();
  const result = await c.env.DB.prepare(
    `INSERT INTO blog_posts (slug, title, description, published_on, image, tag, badge, content, status, position, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`
  )
    .bind(
      slug,
      `${existing.title} (copy)`,
      existing.description,
      existing.published_on,
      existing.image,
      existing.tag,
      existing.badge,
      existing.content,
      position,
      now,
      now
    )
    .run();
  const newId = Number(result.meta.last_row_id);
  await audit(c, "duplicate", "blog_posts", newId);
  await purge(c);
  const row = await c.env.DB.prepare("SELECT * FROM blog_posts WHERE id = ?").bind(newId).first<BlogRow>();
  return c.json({ item: row ? mapBlogPost(row) : null }, 201);
});

adminRoutes.delete("/blog/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Blog post not found." }, 404);
  const result = await c.env.DB.prepare("DELETE FROM blog_posts WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Blog post not found." }, 404);
  await compactPositions(c.env.DB, "blog_posts");
  await audit(c, "delete", "blog_posts", id);
  await purge(c);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Small ordered lists: socials, nav items, tech logos
// ---------------------------------------------------------------------------

adminRoutes.get("/socials", async (c) => {
  const rows = await c.env.DB.prepare("SELECT * FROM socials ORDER BY position ASC, id ASC").all<{
    id: number;
    platform: string;
    label: string;
    url: string;
    position: number;
    visible: number;
  }>();
  return c.json({
    items: (rows.results ?? []).map((row) => ({
      id: row.id,
      platform: row.platform,
      label: row.label,
      url: row.url,
      position: row.position,
      visible: row.visible === 1,
    })),
  });
});

adminRoutes.put("/socials/reorder", jsonBody(reorderInputSchema), async (c) => {
  try {
    await applyOrder(c.env.DB, "socials", c.req.valid("json").ids);
  } catch {
    return c.json<ApiErrorDTO>({ error: "reorder_failed", message: "The order list does not match the current items." }, 400);
  }
  await audit(c, "reorder", "socials");
  await purge(c);
  return c.json({ ok: true });
});

adminRoutes.post("/socials", jsonBody(socialInputSchema), async (c) => {
  const input = c.req.valid("json");
  const position = await nextPosition(c.env.DB, "socials");
  const result = await c.env.DB.prepare(
    "INSERT INTO socials (platform, label, url, position, visible) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(input.platform, input.label, input.url, position, input.visible ? 1 : 0)
    .run();
  const id = Number(result.meta.last_row_id);
  await audit(c, "create", "socials", id);
  await purge(c);
  return c.json({ item: { id, ...input, position } }, 201);
});

adminRoutes.put("/socials/:id", jsonBody(socialInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Social link not found." }, 404);
  const input = c.req.valid("json");
  const result = await c.env.DB.prepare("UPDATE socials SET platform = ?, label = ?, url = ?, visible = ? WHERE id = ?")
    .bind(input.platform, input.label, input.url, input.visible ? 1 : 0, id)
    .run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Social link not found." }, 404);
  await audit(c, "update", "socials", id);
  await purge(c);
  return c.json({ item: { id, ...input } });
});

adminRoutes.delete("/socials/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Social link not found." }, 404);
  const result = await c.env.DB.prepare("DELETE FROM socials WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Social link not found." }, 404);
  await compactPositions(c.env.DB, "socials");
  await audit(c, "delete", "socials", id);
  await purge(c);
  return c.json({ ok: true });
});

adminRoutes.get("/nav", async (c) => {
  const rows = await c.env.DB.prepare("SELECT * FROM nav_items ORDER BY position ASC, id ASC").all<{
    id: number;
    label: string;
    path: string;
    position: number;
    visible: number;
  }>();
  return c.json({
    items: (rows.results ?? []).map((row) => ({
      id: row.id,
      label: row.label,
      path: row.path,
      position: row.position,
      visible: row.visible === 1,
    })),
  });
});

adminRoutes.put("/nav/reorder", jsonBody(reorderInputSchema), async (c) => {
  try {
    await applyOrder(c.env.DB, "nav_items", c.req.valid("json").ids);
  } catch {
    return c.json<ApiErrorDTO>({ error: "reorder_failed", message: "The order list does not match the current items." }, 400);
  }
  await audit(c, "reorder", "nav_items");
  await purge(c);
  return c.json({ ok: true });
});

adminRoutes.post("/nav", jsonBody(navItemInputSchema), async (c) => {
  const input = c.req.valid("json");
  const position = await nextPosition(c.env.DB, "nav_items");
  const result = await c.env.DB.prepare("INSERT INTO nav_items (label, path, position, visible) VALUES (?, ?, ?, ?)")
    .bind(input.label, input.path, position, input.visible ? 1 : 0)
    .run();
  const id = Number(result.meta.last_row_id);
  await audit(c, "create", "nav_items", id);
  await purge(c);
  return c.json({ item: { id, ...input, position } }, 201);
});

adminRoutes.put("/nav/:id", jsonBody(navItemInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Nav item not found." }, 404);
  const input = c.req.valid("json");
  const result = await c.env.DB.prepare("UPDATE nav_items SET label = ?, path = ?, visible = ? WHERE id = ?")
    .bind(input.label, input.path, input.visible ? 1 : 0, id)
    .run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Nav item not found." }, 404);
  await audit(c, "update", "nav_items", id);
  await purge(c);
  return c.json({ item: { id, ...input } });
});

adminRoutes.delete("/nav/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Nav item not found." }, 404);
  const result = await c.env.DB.prepare("DELETE FROM nav_items WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Nav item not found." }, 404);
  await compactPositions(c.env.DB, "nav_items");
  await audit(c, "delete", "nav_items", id);
  await purge(c);
  return c.json({ ok: true });
});

adminRoutes.get("/tech-logos", async (c) => {
  const rows = await c.env.DB.prepare("SELECT * FROM tech_logos ORDER BY position ASC, id ASC").all<{
    id: number;
    name: string;
    image_url: string;
    position: number;
  }>();
  return c.json({
    items: (rows.results ?? []).map((row) => ({ id: row.id, name: row.name, imageUrl: row.image_url, position: row.position })),
  });
});

adminRoutes.put("/tech-logos/reorder", jsonBody(reorderInputSchema), async (c) => {
  try {
    await applyOrder(c.env.DB, "tech_logos", c.req.valid("json").ids);
  } catch {
    return c.json<ApiErrorDTO>({ error: "reorder_failed", message: "The order list does not match the current items." }, 400);
  }
  await audit(c, "reorder", "tech_logos");
  await purge(c);
  return c.json({ ok: true });
});

adminRoutes.post("/tech-logos", jsonBody(techLogoInputSchema), async (c) => {
  const input = c.req.valid("json");
  const position = await nextPosition(c.env.DB, "tech_logos");
  const result = await c.env.DB.prepare("INSERT INTO tech_logos (name, image_url, position) VALUES (?, ?, ?)")
    .bind(input.name, input.imageUrl, position)
    .run();
  const id = Number(result.meta.last_row_id);
  await audit(c, "create", "tech_logos", id);
  await purge(c);
  return c.json({ item: { id, ...input, position } }, 201);
});

adminRoutes.put("/tech-logos/:id", jsonBody(techLogoInputSchema), async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Tech logo not found." }, 404);
  const input = c.req.valid("json");
  const result = await c.env.DB.prepare("UPDATE tech_logos SET name = ?, image_url = ? WHERE id = ?")
    .bind(input.name, input.imageUrl, id)
    .run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Tech logo not found." }, 404);
  await audit(c, "update", "tech_logos", id);
  await purge(c);
  return c.json({ item: { id, ...input } });
});

adminRoutes.delete("/tech-logos/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Tech logo not found." }, 404);
  const result = await c.env.DB.prepare("DELETE FROM tech_logos WHERE id = ?").bind(id).run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Tech logo not found." }, 404);
  await compactPositions(c.env.DB, "tech_logos");
  await audit(c, "delete", "tech_logos", id);
  await purge(c);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// CV sections
// ---------------------------------------------------------------------------

adminRoutes.get("/cv", async (c) => {
  const d1 = c.env.DB;
  const [education, experience, certifications, skills] = await Promise.all([
    d1.prepare("SELECT * FROM cv_education ORDER BY position ASC, id ASC").all(),
    d1.prepare("SELECT * FROM cv_experience ORDER BY position ASC, id ASC").all(),
    d1.prepare("SELECT * FROM cv_certifications ORDER BY position ASC, id ASC").all(),
    d1.prepare("SELECT * FROM cv_skills ORDER BY position ASC, id ASC").all(),
  ]);
  const mapEdu = (row: Record<string, unknown>) => ({
    id: row.id as number,
    title: row.title as string,
    institution: row.institution as string,
    location: row.location as string,
    startYear: row.start_year as string,
    endYear: row.end_year as string,
    position: row.position as number,
  });
  const mapExp = (row: Record<string, unknown>) => ({
    id: row.id as number,
    role: row.role as string,
    company: row.company as string,
    location: row.location as string,
    startYear: row.start_year as string,
    endYear: (row.end_year as string | null) ?? null,
    description: row.description as string,
    position: row.position as number,
  });
  const mapCert = (row: Record<string, unknown>) => ({
    id: row.id as number,
    title: row.title as string,
    url: row.url as string,
    position: row.position as number,
  });
  const mapSkill = (row: Record<string, unknown>) => ({
    id: row.id as number,
    name: row.name as string,
    position: row.position as number,
  });
  return c.json({
    education: (education.results ?? []).map((r) => mapEdu(r as Record<string, unknown>)),
    experience: (experience.results ?? []).map((r) => mapExp(r as Record<string, unknown>)),
    certifications: (certifications.results ?? []).map((r) => mapCert(r as Record<string, unknown>)),
    skills: (skills.results ?? []).map((r) => mapSkill(r as Record<string, unknown>)),
  });
});

/** Generic CV section factory: four simple tables with the same shape. */
function registerCvSection<T>(
  path: string,
  table: string,
  inputSchema: Parameters<typeof jsonBody>[0],
  toColumns: (input: T) => { columns: string[]; values: Array<string | number | null> },
  toUpdate: (input: T) => { set: string; values: Array<string | number | null> }
) {
  adminRoutes.get(`/cv/${path}`, async (c) => {
    const rows = await c.env.DB.prepare(`SELECT * FROM ${table} ORDER BY position ASC, id ASC`).all();
    return c.json({ items: rows.results ?? [] });
  });

  adminRoutes.put(`/cv/${path}/reorder`, jsonBody(reorderInputSchema), async (c) => {
    try {
      await applyOrder(c.env.DB, table, c.req.valid("json").ids);
    } catch {
      return c.json<ApiErrorDTO>({ error: "reorder_failed", message: "The order list does not match the current items." }, 400);
    }
    await audit(c, "reorder", table);
    await purge(c);
    return c.json({ ok: true });
  });

  adminRoutes.post(
    `/cv/${path}`,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jsonBody(inputSchema as any),
    async (c) => {
      const input = c.req.valid("json") as T;
      const { columns, values } = toColumns(input);
      const position = await nextPosition(c.env.DB, table as "projects");
      const result = await c.env.DB.prepare(
        `INSERT INTO ${table} (${columns.join(", ")}, position) VALUES (${columns.map(() => "?").join(", ")}, ?)`
      )
        .bind(...values, position)
        .run();
      const id = Number(result.meta.last_row_id);
      await audit(c, "create", table, id);
      await purge(c);
      const row = await c.env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
      return c.json({ item: row }, 201);
    }
  );

  adminRoutes.put(
    `/cv/${path}/:id`,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jsonBody(inputSchema as any),
    async (c) => {
      const id = parseId(c.req.param("id"));
      if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Item not found." }, 404);
      const input = c.req.valid("json") as T;
      const { set, values } = toUpdate(input);
      const result = await c.env.DB.prepare(`UPDATE ${table} SET ${set} WHERE id = ?`)
        .bind(...values, id)
        .run();
      if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Item not found." }, 404);
      await audit(c, "update", table, id);
      await purge(c);
      const row = await c.env.DB.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
      return c.json({ item: row });
    }
  );

  adminRoutes.delete(`/cv/${path}/:id`, async (c) => {
    const id = parseId(c.req.param("id"));
    if (!id) return c.json<ApiErrorDTO>({ error: "not_found", message: "Item not found." }, 404);
    const result = await c.env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
    if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Item not found." }, 404);
    await compactPositions(c.env.DB, table);
    await audit(c, "delete", table, id);
    await purge(c);
    return c.json({ ok: true });
  });
}

registerCvSection(
  "education",
  "cv_education",
  cvEducationInputSchema,
  (input: { title: string; institution: string; location: string; startYear: string; endYear: string }) => ({
    columns: ["title", "institution", "location", "start_year", "end_year"],
    values: [input.title, input.institution, input.location, input.startYear, input.endYear],
  }),
  (input: { title: string; institution: string; location: string; startYear: string; endYear: string }) => ({
    set: "title = ?, institution = ?, location = ?, start_year = ?, end_year = ?",
    values: [input.title, input.institution, input.location, input.startYear, input.endYear],
  })
);

registerCvSection(
  "experience",
  "cv_experience",
  cvExperienceInputSchema,
  (input: { role: string; company: string; location: string; startYear: string; endYear?: string | null; description: string }) => ({
    columns: ["role", "company", "location", "start_year", "end_year", "description"],
    values: [input.role, input.company, input.location, input.startYear, input.endYear ?? null, input.description],
  }),
  (input: { role: string; company: string; location: string; startYear: string; endYear?: string | null; description: string }) => ({
    set: "role = ?, company = ?, location = ?, start_year = ?, end_year = ?, description = ?",
    values: [input.role, input.company, input.location, input.startYear, input.endYear ?? null, input.description],
  })
);

registerCvSection(
  "certifications",
  "cv_certifications",
  cvCertificationInputSchema,
  (input: { title: string; url: string }) => ({
    columns: ["title", "url"],
    values: [input.title, input.url],
  }),
  (input: { title: string; url: string }) => ({
    set: "title = ?, url = ?",
    values: [input.title, input.url],
  })
);

registerCvSection(
  "skills",
  "cv_skills",
  cvSkillInputSchema,
  (input: { name: string }) => ({ columns: ["name"], values: [input.name] }),
  (input: { name: string }) => ({ set: "name = ?", values: [input.name] })
);

// ---------------------------------------------------------------------------
// Media library (images stored in D1)
// ---------------------------------------------------------------------------

adminRoutes.get("/media", async (c) => {
  const rows = await c.env.DB.prepare("SELECT * FROM media ORDER BY created_at DESC").all<MediaRow>();
  const usage = await getMediaUsage(c.env.DB);
  const body: MediaListDTO = {
    items: (rows.results ?? []).map(toMediaDTO),
    usedBytes: usage.usedBytes,
    quotaBytes: MEDIA_QUOTA_BYTES,
  };
  return c.json(body);
});

adminRoutes.post("/media", async (c) => {
  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    return badRequest(c, "validation_failed", "Send the image as multipart/form-data.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return badRequest(c, "validation_failed", "No file was provided.");
  }
  if (file.size === 0) {
    return badRequest(c, "validation_failed", "The file is empty.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return c.json<ApiErrorDTO>(
      { error: "file_too_large", message: "The image is larger than 1.5 MB. Compress it and try again." },
      413
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImageMime(bytes);
  if (!mime) {
    return c.json<ApiErrorDTO>(
      { error: "unsupported_media_type", message: "Only JPEG, PNG, WebP, AVIF, GIF and SVG images are allowed." },
      415
    );
  }

  const sha256 = await sha256BytesHex(bytes);
  const existing = await c.env.DB.prepare("SELECT * FROM media WHERE sha256 = ?").bind(sha256).first<MediaRow>();
  if (existing) {
    return c.json({ item: toMediaDTO(existing), deduplicated: true }, 200);
  }

  const usage = await getMediaUsage(c.env.DB);
  if (usage.usedBytes + file.size > QUOTA_BYTES) {
    return c.json<ApiErrorDTO>(
      { error: "quota_exceeded", message: "The media storage quota (300 MB) is full. Delete some images first." },
      413
    );
  }

  const altValue = form.get("alt");
  const alt = typeof altValue === "string" ? altValue.trim().slice(0, 300) : "";
  const widthValue = Number(form.get("width"));
  const heightValue = Number(form.get("height"));
  const width = Number.isFinite(widthValue) && widthValue > 0 ? Math.round(widthValue) : null;
  const height = Number.isFinite(heightValue) && heightValue > 0 ? Math.round(heightValue) : null;

  const id = crypto.randomUUID();
  const key = `${sha256.slice(0, 16)}-${sanitiseFilename(file.name, mime)}`;
  const createdAt = Date.now();

  // Insert metadata and bytes together in one batch.
  await c.env.DB.batch([
    c.env.DB.prepare(
      "INSERT INTO media (id, key, filename, mime, size_bytes, width, height, alt, sha256, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(id, key, file.name.slice(0, 200), mime, bytes.length, width, height, alt, sha256, createdAt),
    c.env.DB.prepare("INSERT INTO media_blobs (media_id, data) VALUES (?, ?)").bind(id, bytesToBase64(bytes)),
  ]);

  await audit(c, "upload", "media", id);
  await purge(c);

  const row: MediaRow = {
    id,
    key,
    filename: file.name.slice(0, 200),
    mime,
    size_bytes: bytes.length,
    width,
    height,
    alt,
    sha256,
    created_at: createdAt,
  };
  return c.json({ item: toMediaDTO(row), deduplicated: false }, 201);
});

adminRoutes.patch("/media/:id", jsonBody(mediaAltSchema), async (c) => {
  const id = c.req.param("id");
  const { alt } = c.req.valid("json");
  const result = await c.env.DB.prepare("UPDATE media SET alt = ? WHERE id = ?").bind(alt, id).run();
  if (!result.meta.changes) return c.json<ApiErrorDTO>({ error: "not_found", message: "Image not found." }, 404);
  await audit(c, "update", "media", id);
  const row = await c.env.DB.prepare("SELECT * FROM media WHERE id = ?").bind(id).first<MediaRow>();
  const item: MediaDTO | null = row ? toMediaDTO(row) : null;
  return c.json({ item });
});

adminRoutes.delete("/media/:id", async (c) => {
  const id = c.req.param("id");
  const row = await c.env.DB.prepare("SELECT * FROM media WHERE id = ?").bind(id).first<MediaRow>();
  if (!row) return c.json<ApiErrorDTO>({ error: "not_found", message: "Image not found." }, 404);

  const references = await findMediaReferences(c.env.DB, `/media/${row.key}`);
  if (references.length > 0) {
    return c.json<ApiErrorDTO>(
      {
        error: "in_use",
        message: "This image is still used in the site. Remove it there first.",
        references,
      },
      409
    );
  }

  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM media_blobs WHERE media_id = ?").bind(id),
    c.env.DB.prepare("DELETE FROM media WHERE id = ?").bind(id),
  ]);
  await audit(c, "delete", "media", id);
  try {
    await caches.default.delete(new Request(new URL(`/media/${row.key}`, c.req.url).toString()));
  } catch {
    // Cache purge is best-effort.
  }
  return c.json({ ok: true });
});
