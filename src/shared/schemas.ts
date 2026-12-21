import { z } from "zod";

/**
 * Shared DTO types and Zod validation schemas.
 * Imported by both the React client and the Worker.
 */

export const CONTENT_STATUSES = ["draft", "published"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const KNOWN_ROUTES = ["/", "/projects", "/services", "/store", "/blog", "/cv"] as const;

export const MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/svg+xml",
] as const;

/**
 * Hard server cap for one uploaded file: 1.5 MB (1,500,000 bytes).
 * The image bytes are stored as base64 TEXT in D1, whose value size limit is
 * 2,000,000 bytes; 1,500,000 raw bytes becomes exactly 2,000,000 base64 chars.
 * See docs/ADR/0004-image-storage-in-d1.md.
 */
export const MEDIA_MAX_BYTES = 1_500_000;
/** Soft quota for all media stored in D1 (300 MB). */
export const MEDIA_QUOTA_BYTES = 300 * 1024 * 1024;
/** Warn threshold (80 % of the quota). */
export const MEDIA_WARN_BYTES = MEDIA_QUOTA_BYTES * 0.8;

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

export const httpUrlSchema = z
  .string()
  .trim()
  .min(1, "URL is required")
  .refine((value) => /^https?:\/\/[^\s]+$/i.test(value), "Must be a valid http(s) URL");

export const imagePathSchema = z
  .string()
  .trim()
  .min(1, "Image is required")
  .refine(
    (value) => value.startsWith("/") || /^https?:\/\//i.test(value),
    "Image must be a local path (/...) or an http(s) URL"
  );

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(120, "Slug is too long")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens");

const optionalText = z
  .string()
  .trim()
  .max(200, "Too long")
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional();

const stringListSchema = z.array(z.string().trim().min(1)).max(100);

// ---------------------------------------------------------------------------
// DTO types
// ---------------------------------------------------------------------------

export interface SiteSettingsDTO {
  name: string;
  firstName: string;
  role: string;
  tagline: string;
  bio: string;
  email: string;
  availabilityStatus: string;
  heroImage: string;
  navbarImage: string;
  metaTitle: string;
  metaDescription: string;
}

export interface SocialDTO {
  id: number;
  platform: string;
  label: string;
  url: string;
  position: number;
  visible: boolean;
}

export interface NavItemDTO {
  id: number;
  label: string;
  path: string;
  position: number;
  visible: boolean;
}

export interface TechLogoDTO {
  id: number;
  name: string;
  imageUrl: string;
  position: number;
}

export interface PublicProjectDTO {
  id: number;
  slug: string;
  title: string;
  description: string;
  image: string;
  badge: string | null;
  details: string[];
  stack: string[];
  liveUrl: string | null;
  position: number;
}

export interface PublicServiceDTO {
  id: number;
  title: string;
  description: string;
  badge: string | null;
  icon: string;
  position: number;
}

export interface PublicStoreItemDTO {
  id: number;
  slug: string;
  title: string;
  description: string;
  price: string;
  oldPrice: string;
  image: string;
  badge: string | null;
  affiliateUrl: string;
  position: number;
}

export interface PublicBlogPostDTO {
  id: number;
  slug: string;
  title: string;
  description: string;
  publishedOn: string;
  image: string;
  tag: string | null;
  badge: string | null;
  content: string[];
  position: number;
}

export interface CvEducationDTO {
  id: number;
  title: string;
  institution: string;
  location: string;
  startYear: string;
  endYear: string;
  position: number;
}

export interface CvExperienceDTO {
  id: number;
  role: string;
  company: string;
  location: string;
  startYear: string;
  endYear: string | null;
  description: string;
  position: number;
}

export interface CvCertificationDTO {
  id: number;
  title: string;
  url: string;
  position: number;
}

export interface CvSkillDTO {
  id: number;
  name: string;
  position: number;
}

export interface CvDTO {
  education: CvEducationDTO[];
  experience: CvExperienceDTO[];
  certifications: CvCertificationDTO[];
  skills: CvSkillDTO[];
}

export interface BootstrapDTO {
  settings: SiteSettingsDTO;
  socials: SocialDTO[];
  nav: NavItemDTO[];
  copy: Record<string, string>;
  techLogos: TechLogoDTO[];
  projects: PublicProjectDTO[];
  services: PublicServiceDTO[];
  storeItems: PublicStoreItemDTO[];
  blogPosts: PublicBlogPostDTO[];
  cv: CvDTO;
}

export interface MediaDTO {
  id: string;
  key: string;
  filename: string;
  mime: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  url: string;
  createdAt: number;
}

export interface MediaUsageDTO {
  entity: string;
  id: number | string;
  title: string;
  field: string;
}

export interface MediaListDTO {
  items: MediaDTO[];
  usedBytes: number;
  quotaBytes: number;
}

export interface AuditEntryDTO {
  id: number;
  action: string;
  entity: string;
  entityId: string | null;
  githubId: string | null;
  createdAt: number;
}

export interface DashboardDTO {
  counts: Record<string, number>;
  drafts: Record<string, number>;
  recentAudit: AuditEntryDTO[];
  media: { usedBytes: number; quotaBytes: number; count: number };
}

export interface MeDTO {
  authenticated: boolean;
  user?: {
    githubId: string;
    githubLogin: string;
    avatarUrl: string | null;
  };
}

export interface ApiErrorDTO {
  error: string;
  message?: string;
  fields?: Record<string, string[]>;
  references?: MediaUsageDTO[];
}

// ---------------------------------------------------------------------------
// Response schema (used by smoke tests / E2E to validate bootstrap payloads)
// ---------------------------------------------------------------------------

export const bootstrapSchema = z.object({
  settings: z.object({
    name: z.string(),
    firstName: z.string(),
    role: z.string(),
    tagline: z.string(),
    bio: z.string(),
    email: z.string(),
    availabilityStatus: z.string(),
    heroImage: z.string(),
    navbarImage: z.string(),
    metaTitle: z.string(),
    metaDescription: z.string(),
  }),
  socials: z.array(z.object({ id: z.number(), platform: z.string(), label: z.string(), url: z.string(), position: z.number(), visible: z.boolean() })),
  nav: z.array(z.object({ id: z.number(), label: z.string(), path: z.string(), position: z.number(), visible: z.boolean() })),
  copy: z.record(z.string(), z.string()),
  techLogos: z.array(z.object({ id: z.number(), name: z.string(), imageUrl: z.string(), position: z.number() })),
  projects: z.array(
    z.object({
      id: z.number(),
      slug: z.string(),
      title: z.string(),
      description: z.string(),
      image: z.string(),
      badge: z.string().nullable(),
      details: z.array(z.string()),
      stack: z.array(z.string()),
      liveUrl: z.string().nullable(),
      position: z.number(),
    })
  ),
  services: z.array(z.object({ id: z.number(), title: z.string(), description: z.string(), badge: z.string().nullable(), icon: z.string(), position: z.number() })),
  storeItems: z.array(
    z.object({
      id: z.number(),
      slug: z.string(),
      title: z.string(),
      description: z.string(),
      price: z.string(),
      oldPrice: z.string(),
      image: z.string(),
      badge: z.string().nullable(),
      affiliateUrl: z.string(),
      position: z.number(),
    })
  ),
  blogPosts: z.array(
    z.object({
      id: z.number(),
      slug: z.string(),
      title: z.string(),
      description: z.string(),
      publishedOn: z.string(),
      image: z.string(),
      tag: z.string().nullable(),
      badge: z.string().nullable(),
      content: z.array(z.string()),
      position: z.number(),
    })
  ),
  cv: z.object({
    education: z.array(z.unknown()),
    experience: z.array(z.unknown()),
    certifications: z.array(z.unknown()),
    skills: z.array(z.unknown()),
  }),
});

// ---------------------------------------------------------------------------
// Input schemas (admin)
// ---------------------------------------------------------------------------

export const siteSettingsInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  firstName: z.string().trim().min(1, "First name is required").max(60),
  role: z.string().trim().min(1, "Role is required").max(120),
  tagline: z.string().trim().max(300).default(""),
  bio: z.string().trim().max(3000).default(""),
  email: z.string().trim().email("Enter a valid email address"),
  availabilityStatus: z.string().trim().max(120).default(""),
  heroImage: imagePathSchema,
  navbarImage: imagePathSchema,
  metaTitle: z.string().trim().max(120).default(""),
  metaDescription: z.string().trim().max(300).default(""),
});

export const socialInputSchema = z.object({
  platform: z.string().trim().min(1, "Platform is required").max(40),
  label: z.string().trim().min(1, "Label is required").max(60),
  url: httpUrlSchema,
  visible: z.boolean().default(true),
});

export const navItemInputSchema = z.object({
  label: z.string().trim().min(1, "Label is required").max(40),
  path: z.enum(KNOWN_ROUTES, { message: "Path must be a known route" }),
  visible: z.boolean().default(true),
});

export const techLogoInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
  imageUrl: imagePathSchema,
});

export const projectInputSchema = z.object({
  slug: slugSchema.optional(),
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().trim().min(1, "Description is required").max(2000),
  image: imagePathSchema,
  badge: optionalText,
  details: stringListSchema.default([]),
  stack: stringListSchema.default([]),
  liveUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || v === "#" || /^https?:\/\/[^\s]+$/i.test(v), "Must be # or a valid http(s) URL")
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  status: z.enum(CONTENT_STATUSES).default("published"),
});

export const serviceInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().trim().min(1, "Description is required").max(2000),
  badge: optionalText,
  icon: z.string().trim().min(1, "Icon is required").max(40).default("terminal"),
  status: z.enum(CONTENT_STATUSES).default("published"),
});

export const storeItemInputSchema = z.object({
  slug: slugSchema.optional(),
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().trim().min(1, "Description is required").max(2000),
  price: z.string().trim().min(1, "Price is required").max(40),
  oldPrice: z.string().trim().max(40).default(""),
  image: imagePathSchema,
  badge: optionalText,
  affiliateUrl: httpUrlSchema,
  status: z.enum(CONTENT_STATUSES).default("published"),
});

export const blogPostInputSchema = z.object({
  slug: slugSchema.optional(),
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().trim().min(1, "Description is required").max(2000),
  publishedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in YYYY-MM-DD format"),
  image: imagePathSchema,
  tag: optionalText,
  badge: optionalText,
  content: stringListSchema.default([]),
  status: z.enum(CONTENT_STATUSES).default("published"),
});

export const cvEducationInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  institution: z.string().trim().min(1, "Institution is required").max(200),
  location: z.string().trim().max(200).default(""),
  startYear: z.string().trim().min(1, "Start year is required").max(20),
  endYear: z.string().trim().min(1, "End year is required").max(20),
});

export const cvExperienceInputSchema = z.object({
  role: z.string().trim().min(1, "Role is required").max(200),
  company: z.string().trim().min(1, "Company is required").max(200),
  location: z.string().trim().max(200).default(""),
  startYear: z.string().trim().min(1, "Start year is required").max(20),
  endYear: z
    .string()
    .trim()
    .max(20)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  description: z.string().trim().max(3000).default(""),
});

export const cvCertificationInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  url: z
    .string()
    .trim()
    .refine((v) => v === "" || v === "#" || /^https?:\/\/[^\s]+$/i.test(v), "Must be # or a valid http(s) URL")
    .transform((v) => (v === "" ? "#" : v)),
});

export const cvSkillInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
});

export const reorderInputSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1, "Provide at least one ID"),
});

export const pageCopyUpdateSchema = z.object({
  values: z.record(z.string().min(1), z.string().max(2000)),
});

export const mediaAltSchema = z.object({
  alt: z.string().trim().max(300),
});

export const statusInputSchema = z.object({
  status: z.enum(CONTENT_STATUSES),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsInputSchema>;
export type SocialInput = z.infer<typeof socialInputSchema>;
export type NavItemInput = z.infer<typeof navItemInputSchema>;
export type TechLogoInput = z.infer<typeof techLogoInputSchema>;
export type ProjectInput = z.infer<typeof projectInputSchema>;
export type ServiceInput = z.infer<typeof serviceInputSchema>;
export type StoreItemInput = z.infer<typeof storeItemInputSchema>;
export type BlogPostInput = z.infer<typeof blogPostInputSchema>;
export type CvEducationInput = z.infer<typeof cvEducationInputSchema>;
export type CvExperienceInput = z.infer<typeof cvExperienceInputSchema>;
export type CvCertificationInput = z.infer<typeof cvCertificationInputSchema>;
export type CvSkillInput = z.infer<typeof cvSkillInputSchema>;
