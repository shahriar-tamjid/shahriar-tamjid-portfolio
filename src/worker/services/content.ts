import { asc, eq } from "drizzle-orm";
import { createDb } from "../db/client";
import * as t from "../db/schema";
import type {
  BootstrapDTO,
  BlogPostInput,
  CvCertificationDTO,
  CvDTO,
  CvEducationDTO,
  CvExperienceDTO,
  CvSkillDTO,
  NavItemDTO,
  PublicBlogPostDTO,
  PublicProjectDTO,
  PublicServiceDTO,
  PublicStoreItemDTO,
  SiteSettingsDTO,
  SocialDTO,
  TechLogoDTO,
} from "@shared/schemas";

/** Parse a JSON string array safely. */
export function parseStringArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter((item): item is string => typeof item === "string");
    return [];
  } catch {
    return [];
  }
}

/**
 * Build the single public bootstrap payload: everything the public site
 * needs in one read. Only published content is included and no internal
 * columns (status, timestamps) or media blobs are ever selected.
 */
export async function getBootstrap(d1: D1Database): Promise<BootstrapDTO> {
  const db = createDb(d1);

  const [
    settingsRows,
    socialsRows,
    navRows,
    copyRows,
    logoRows,
    projectRows,
    serviceRows,
    storeRows,
    blogRows,
    eduRows,
    expRows,
    certRows,
    skillRows,
  ] = await Promise.all([
    db.select().from(t.siteSettings).where(eq(t.siteSettings.id, 1)).limit(1),
    db.select().from(t.socials).where(eq(t.socials.visible, true)).orderBy(asc(t.socials.position), asc(t.socials.id)),
    db.select().from(t.navItems).where(eq(t.navItems.visible, true)).orderBy(asc(t.navItems.position), asc(t.navItems.id)),
    db.select().from(t.pageCopy),
    db.select().from(t.techLogos).orderBy(asc(t.techLogos.position), asc(t.techLogos.id)),
    db
      .select({
        id: t.projects.id,
        slug: t.projects.slug,
        title: t.projects.title,
        description: t.projects.description,
        image: t.projects.image,
        badge: t.projects.badge,
        details: t.projects.details,
        stack: t.projects.stack,
        liveUrl: t.projects.liveUrl,
        position: t.projects.position,
      })
      .from(t.projects)
      .where(eq(t.projects.status, "published"))
      .orderBy(asc(t.projects.position), asc(t.projects.id)),
    db
      .select({
        id: t.services.id,
        title: t.services.title,
        description: t.services.description,
        badge: t.services.badge,
        icon: t.services.icon,
        position: t.services.position,
      })
      .from(t.services)
      .where(eq(t.services.status, "published"))
      .orderBy(asc(t.services.position), asc(t.services.id)),
    db
      .select({
        id: t.storeItems.id,
        slug: t.storeItems.slug,
        title: t.storeItems.title,
        description: t.storeItems.description,
        price: t.storeItems.price,
        oldPrice: t.storeItems.oldPrice,
        image: t.storeItems.image,
        badge: t.storeItems.badge,
        affiliateUrl: t.storeItems.affiliateUrl,
        position: t.storeItems.position,
      })
      .from(t.storeItems)
      .where(eq(t.storeItems.status, "published"))
      .orderBy(asc(t.storeItems.position), asc(t.storeItems.id)),
    db
      .select({
        id: t.blogPosts.id,
        slug: t.blogPosts.slug,
        title: t.blogPosts.title,
        description: t.blogPosts.description,
        publishedOn: t.blogPosts.publishedOn,
        image: t.blogPosts.image,
        tag: t.blogPosts.tag,
        badge: t.blogPosts.badge,
        content: t.blogPosts.content,
        position: t.blogPosts.position,
      })
      .from(t.blogPosts)
      .where(eq(t.blogPosts.status, "published"))
      .orderBy(asc(t.blogPosts.position), asc(t.blogPosts.id)),
    db.select().from(t.cvEducation).orderBy(asc(t.cvEducation.position), asc(t.cvEducation.id)),
    db.select().from(t.cvExperience).orderBy(asc(t.cvExperience.position), asc(t.cvExperience.id)),
    db.select().from(t.cvCertifications).orderBy(asc(t.cvCertifications.position), asc(t.cvCertifications.id)),
    db.select().from(t.cvSkills).orderBy(asc(t.cvSkills.position), asc(t.cvSkills.id)),
  ]);

  const settingsRow = settingsRows[0];
  if (!settingsRow) {
    throw new Error("Site settings are not configured. Run the seed script.");
  }

  const settings: SiteSettingsDTO = {
    name: settingsRow.name,
    firstName: settingsRow.firstName,
    role: settingsRow.role,
    tagline: settingsRow.tagline,
    bio: settingsRow.bio,
    email: settingsRow.email,
    availabilityStatus: settingsRow.availabilityStatus,
    heroImage: settingsRow.heroImage,
    navbarImage: settingsRow.navbarImage,
    metaTitle: settingsRow.metaTitle,
    metaDescription: settingsRow.metaDescription,
  };

  const socials: SocialDTO[] = socialsRows.map((row) => ({
    id: row.id,
    platform: row.platform,
    label: row.label,
    url: row.url,
    position: row.position,
    visible: row.visible,
  }));

  const nav: NavItemDTO[] = navRows.map((row) => ({
    id: row.id,
    label: row.label,
    path: row.path,
    position: row.position,
    visible: row.visible,
  }));

  const copy: Record<string, string> = {};
  for (const row of copyRows) copy[row.key] = row.value;

  const techLogos: TechLogoDTO[] = logoRows.map((row) => ({
    id: row.id,
    name: row.name,
    imageUrl: row.imageUrl,
    position: row.position,
  }));

  const projects: PublicProjectDTO[] = projectRows.map((row) => ({
    ...row,
    details: parseStringArray(row.details),
    stack: parseStringArray(row.stack),
  }));

  const services: PublicServiceDTO[] = serviceRows.map((row) => ({ ...row }));

  const storeItems: PublicStoreItemDTO[] = storeRows.map((row) => ({ ...row }));

  const blogPosts: PublicBlogPostDTO[] = blogRows.map((row) => ({
    ...row,
    content: parseStringArray(row.content),
  }));

  const cv: CvDTO = {
    education: eduRows.map(
      (row): CvEducationDTO => ({
        id: row.id,
        title: row.title,
        institution: row.institution,
        location: row.location,
        startYear: row.startYear,
        endYear: row.endYear,
        position: row.position,
      })
    ),
    experience: expRows.map(
      (row): CvExperienceDTO => ({
        id: row.id,
        role: row.role,
        company: row.company,
        location: row.location,
        startYear: row.startYear,
        endYear: row.endYear,
        description: row.description,
        position: row.position,
      })
    ),
    certifications: certRows.map(
      (row): CvCertificationDTO => ({
        id: row.id,
        title: row.title,
        url: row.url,
        position: row.position,
      })
    ),
    skills: skillRows.map(
      (row): CvSkillDTO => ({
        id: row.id,
        name: row.name,
        position: row.position,
      })
    ),
  };

  return { settings, socials, nav, copy, techLogos, projects, services, storeItems, blogPosts, cv };
}

/** Serialise a blog post row's JSON fields (used by admin routes). */
export function parseBlogContent(post: { content: string }): BlogPostInput["content"] {
  return parseStringArray(post.content);
}
