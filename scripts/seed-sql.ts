/**
 * Seed SQL builder shared by scripts/seed.ts and the automated tests.
 */
import {
  seedSiteSettings,
  seedSocials,
  seedNavItems,
  seedTechLogos,
  seedProjects,
  seedServices,
  seedStoreItems,
  seedBlogPosts,
  seedCvEducation,
  seedCvExperience,
  seedCvCertifications,
  seedCvSkills,
  seedPageCopy,
} from "./seed-data";

type SqlValue = string | number | null;

function q(value: SqlValue): string {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${value.replace(/'/g, "''")}'`;
}

function insert(table: string, columns: string[], rows: SqlValue[][]): string[] {
  return rows.map(
    (row) => `INSERT OR IGNORE INTO ${table} (${columns.join(", ")}) VALUES (${row.map(q).join(", ")});`
  );
}

/** Build every idempotent seed statement. */
export function buildSeedStatements(): string[] {
  const lines: string[] = [];

  const s = seedSiteSettings;
  lines.push(
    ...insert(
      "site_settings",
      [
        "id",
        "name",
        "first_name",
        "role",
        "tagline",
        "bio",
        "email",
        "availability_status",
        "hero_image",
        "navbar_image",
        "meta_title",
        "meta_description",
      ],
      [
        [
          1,
          s.name,
          s.firstName,
          s.role,
          s.tagline,
          s.bio,
          s.email,
          s.availabilityStatus,
          s.heroImage,
          s.navbarImage,
          s.metaTitle,
          s.metaDescription,
        ],
      ]
    )
  );

  lines.push(
    ...insert(
      "socials",
      ["id", "platform", "label", "url", "position", "visible"],
      seedSocials.map((item, i) => [i + 1, item.platform, item.label, item.url, i, 1])
    )
  );

  lines.push(
    ...insert(
      "nav_items",
      ["id", "label", "path", "position", "visible"],
      seedNavItems.map((item, i) => [i + 1, item.label, item.path, i, 1])
    )
  );

  lines.push(
    ...insert(
      "page_copy",
      ["id", "key", "value"],
      Object.entries(seedPageCopy).map(([key, value], i) => [i + 1, key, value])
    )
  );

  lines.push(
    ...insert(
      "tech_logos",
      ["id", "name", "image_url", "position"],
      seedTechLogos.map((item, i) => [i + 1, item.name, item.imageUrl, i])
    )
  );

  lines.push(
    ...insert(
      "projects",
      [
        "id",
        "slug",
        "title",
        "description",
        "image",
        "badge",
        "details",
        "stack",
        "live_url",
        "status",
        "position",
      ],
      seedProjects.map((item, i) => [
        i + 1,
        item.slug,
        item.title,
        item.description,
        item.image,
        item.badge,
        JSON.stringify(item.details),
        JSON.stringify(item.stack),
        item.liveUrl,
        "published",
        i,
      ])
    )
  );

  lines.push(
    ...insert(
      "services",
      ["id", "title", "description", "badge", "icon", "status", "position"],
      seedServices.map((item, i) => [i + 1, item.title, item.description, item.badge, item.icon, "published", i])
    )
  );

  lines.push(
    ...insert(
      "store_items",
      [
        "id",
        "slug",
        "title",
        "description",
        "price",
        "old_price",
        "image",
        "badge",
        "affiliate_url",
        "status",
        "position",
      ],
      seedStoreItems.map((item, i) => [
        i + 1,
        item.slug,
        item.title,
        item.description,
        item.price,
        item.oldPrice,
        item.image,
        item.badge,
        item.affiliateUrl,
        "published",
        i,
      ])
    )
  );

  lines.push(
    ...insert(
      "blog_posts",
      [
        "id",
        "slug",
        "title",
        "description",
        "published_on",
        "image",
        "tag",
        "badge",
        "content",
        "status",
        "position",
      ],
      seedBlogPosts.map((item, i) => [
        i + 1,
        item.slug,
        item.title,
        item.description,
        item.publishedOn,
        item.image,
        item.tag,
        item.badge,
        JSON.stringify(item.content),
        "published",
        i,
      ])
    )
  );

  lines.push(
    ...insert(
      "cv_education",
      ["id", "title", "institution", "location", "start_year", "end_year", "position"],
      seedCvEducation.map((item, i) => [
        i + 1,
        item.title,
        item.institution,
        item.location,
        item.startYear,
        item.endYear,
        i,
      ])
    )
  );

  lines.push(
    ...insert(
      "cv_experience",
      ["id", "role", "company", "location", "start_year", "end_year", "description", "position"],
      seedCvExperience.map((item, i) => [
        i + 1,
        item.role,
        item.company,
        item.location,
        item.startYear,
        item.endYear,
        item.description,
        i,
      ])
    )
  );

  lines.push(
    ...insert(
      "cv_certifications",
      ["id", "title", "url", "position"],
      seedCvCertifications.map((item, i) => [i + 1, item.title, item.url, i])
    )
  );

  lines.push(
    ...insert(
      "cv_skills",
      ["id", "name", "position"],
      seedCvSkills.map((item, i) => [i + 1, item.name, i])
    )
  );

  return lines;
}
