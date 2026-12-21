/** Slug helpers. */

/** Turn a title into a URL-friendly slug: lowercase, hyphens, no accents. */
export function slugify(title: string): string {
  const base = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 100)
    .replace(/-+$/g, "");
  return base || "item";
}

/**
 * Make a unique slug within a table: appends -2, -3, ... on collision.
 * `excludeId` lets an existing row keep its own slug on update.
 */
export async function uniqueSlug(
  d1: D1Database,
  table: "projects" | "store_items" | "blog_posts",
  desired: string,
  excludeId?: number
): Promise<string> {
  const base = slugify(desired);
  let candidate = base;
  let suffix = 1;

  for (let attempt = 0; attempt < 100; attempt++) {
    const row = await d1
      .prepare(`SELECT id FROM ${table} WHERE slug = ? LIMIT 1`)
      .bind(candidate)
      .first<{ id: number }>();
    if (!row || row.id === excludeId) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  // Extremely unlikely fallback: add a random suffix.
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}
