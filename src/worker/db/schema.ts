import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, index } from "drizzle-orm/sqlite-core";

/**
 * Database schema (D1 / SQLite).
 * Migrations are generated with `drizzle-kit generate` into /migrations and
 * applied with `wrangler d1 migrations apply`. This file is the only source of
 * truth for the schema.
 */

const now = sql`(unixepoch() * 1000)`;

/** Singleton row (id = 1) holding global site identity and SEO settings. */
export const siteSettings = sqliteTable("site_settings", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  firstName: text("first_name").notNull(),
  role: text("role").notNull(),
  tagline: text("tagline").notNull(),
  bio: text("bio").notNull(),
  email: text("email").notNull(),
  availabilityStatus: text("availability_status").notNull(),
  heroImage: text("hero_image").notNull(),
  navbarImage: text("navbar_image").notNull(),
  metaTitle: text("meta_title").notNull(),
  metaDescription: text("meta_description").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(now),
});

export const socials = sqliteTable("socials", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  platform: text("platform").notNull(),
  label: text("label").notNull(),
  url: text("url").notNull(),
  position: integer("position").notNull().default(0),
  visible: integer("visible", { mode: "boolean" }).notNull().default(true),
});

export const navItems = sqliteTable("nav_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  label: text("label").notNull(),
  path: text("path").notNull(),
  position: integer("position").notNull().default(0),
  visible: integer("visible", { mode: "boolean" }).notNull().default(true),
});

export const pageCopy = sqliteTable("page_copy", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(now),
});

export const techLogos = sqliteTable("tech_logos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  imageUrl: text("image_url").notNull(),
  position: integer("position").notNull().default(0),
});

export const projects = sqliteTable(
  "projects",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    image: text("image").notNull(),
    badge: text("badge"),
    /** JSON array of strings. */
    details: text("details").notNull().default("[]"),
    /** JSON array of strings. */
    stack: text("stack").notNull().default("[]"),
    liveUrl: text("live_url"),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("published"),
    position: integer("position").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(now),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(now),
  },
  (table) => [index("projects_status_position_idx").on(table.status, table.position)]
);

export const services = sqliteTable(
  "services",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    badge: text("badge"),
    icon: text("icon").notNull().default("terminal"),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("published"),
    position: integer("position").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(now),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(now),
  },
  (table) => [index("services_status_position_idx").on(table.status, table.position)]
);

export const storeItems = sqliteTable(
  "store_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    price: text("price").notNull(),
    oldPrice: text("old_price").notNull(),
    image: text("image").notNull(),
    badge: text("badge"),
    affiliateUrl: text("affiliate_url").notNull(),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("published"),
    position: integer("position").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(now),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(now),
  },
  (table) => [index("store_items_status_position_idx").on(table.status, table.position)]
);

export const blogPosts = sqliteTable(
  "blog_posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    /** ISO date string (YYYY-MM-DD); rendered in the site's "Sep 10 2022" format. */
    publishedOn: text("published_on").notNull(),
    image: text("image").notNull(),
    tag: text("tag"),
    badge: text("badge"),
    /** JSON array of strings (paragraphs). */
    content: text("content").notNull().default("[]"),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("published"),
    position: integer("position").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(now),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(now),
  },
  (table) => [index("blog_posts_status_position_idx").on(table.status, table.position)]
);

export const cvEducation = sqliteTable("cv_education", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  institution: text("institution").notNull(),
  location: text("location").notNull(),
  startYear: text("start_year").notNull(),
  endYear: text("end_year").notNull(),
  position: integer("position").notNull().default(0),
});

export const cvExperience = sqliteTable("cv_experience", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  role: text("role").notNull(),
  company: text("company").notNull(),
  location: text("location").notNull(),
  startYear: text("start_year").notNull(),
  /** Null means "Present". */
  endYear: text("end_year"),
  description: text("description").notNull().default(""),
  position: integer("position").notNull().default(0),
});

export const cvCertifications = sqliteTable("cv_certifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  url: text("url").notNull().default("#"),
  position: integer("position").notNull().default(0),
});

export const cvSkills = sqliteTable("cv_skills", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  position: integer("position").notNull().default(0),
});

/** Media metadata only; never contains bytes. */
export const media = sqliteTable("media", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  filename: text("filename").notNull(),
  mime: text("mime").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  width: integer("width"),
  height: integer("height"),
  alt: text("alt").notNull().default(""),
  sha256: text("sha256").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(now),
});

/**
 * Image bytes, 1:1 with `media`. Stored as base64 TEXT (see ADR 0004) and
 * only ever read by `GET /media/:key`.
 */
export const mediaBlobs = sqliteTable("media_blobs", {
  mediaId: text("media_id")
    .primaryKey()
    .references(() => media.id, { onDelete: "cascade" }),
  data: text("data").notNull(),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  githubId: text("github_id").notNull(),
  githubLogin: text("github_login").notNull(),
  avatarUrl: text("avatar_url"),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(now),
});

export const auditLog = sqliteTable("audit_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  githubId: text("github_id"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(now),
});
