import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { bootstrapSchema } from "../src/shared/schemas";
import { request } from "./helpers";

describe("public bootstrap API", () => {
  it("returns a payload that matches the shared Zod schema", async () => {
    const res = await request("/api/public/bootstrap");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("cache-control")).toBe("public, max-age=0, s-maxage=60, stale-while-revalidate=300");
    expect(res.headers.get("etag")).toBeTruthy();
    const json: unknown = await res.json();
    const parsed = bootstrapSchema.parse(json);
    expect(parsed.settings.name).toBe("Shahriar Tamjid");
    expect(parsed.projects.length).toBe(5);
    expect(parsed.services.length).toBe(4);
    expect(parsed.storeItems.length).toBe(3);
    expect(parsed.blogPosts.length).toBe(3);
    expect(parsed.nav.length).toBe(6);
    expect(parsed.socials.map((s) => s.label)).toEqual(["GitHub", "LinkedIn", "X (Twitter)", "Instagram"]);
    expect(parsed.copy["home.projects.heading"]).toBe("Featured projects");
    expect(parsed.cv.skills.length).toBe(15);
  });

  it("supports ETag revalidation with 304", async () => {
    const first = await request("/api/public/bootstrap");
    const etag = first.headers.get("etag")!;
    const second = await request("/api/public/bootstrap", { headers: { "If-None-Match": etag } });
    expect(second.status).toBe(304);
    expect((await second.text()).length).toBe(0);
  });

  it("excludes drafts and internal columns from public responses", async () => {
    await env.DB.prepare(
      `INSERT INTO projects (slug, title, description, image, details, stack, status, position, created_at, updated_at)
       VALUES ('draft-only', 'Draft only', 'desc', '/post_img.webp', '[]', '[]', 'draft', 99, 1, 1)`
    ).run();
    try {
      const res = await request("/api/public/bootstrap");
      const body = (await res.json()) as {
        projects: Array<Record<string, unknown>>;
      };
      expect(body.projects.some((p) => p.slug === "draft-only")).toBe(false);
      for (const project of body.projects) {
        expect(project).not.toHaveProperty("status");
        expect(project).not.toHaveProperty("createdAt");
        expect(project).not.toHaveProperty("updatedAt");
      }
    } finally {
      await env.DB.prepare("DELETE FROM projects WHERE slug = 'draft-only'").run();
    }
  });

  it("never includes media blob data in the bootstrap payload", async () => {
    const marker = btoa("SECRET_BLOB_MARKER_" + "x".repeat(64));
    await env.DB.prepare(
      "INSERT INTO media (id, key, filename, mime, size_bytes, alt, sha256, created_at) VALUES ('m1', '0123456789abcdef-x.png', 'x.png', 'image/png', 10, '', 'hash-marker', 1)"
    ).run();
    await env.DB.prepare("INSERT INTO media_blobs (media_id, data) VALUES ('m1', ?)").bind(marker).run();
    try {
      const res = await request("/api/public/bootstrap");
      const text = await res.text();
      expect(text).not.toContain("SECRET_BLOB_MARKER");
      expect(text).not.toContain("media_blobs");
      expect(text).not.toContain("0123456789abcdef-x.png");
    } finally {
      await env.DB.prepare("DELETE FROM media_blobs WHERE media_id = 'm1'").run();
      await env.DB.prepare("DELETE FROM media WHERE id = 'm1'").run();
    }
  });

  it("serves health and returns JSON 404 for unknown API routes", async () => {
    const health = await request("/api/health");
    expect(health.status).toBe(200);
    const missing = await request("/api/nope");
    expect(missing.status).toBe(404);
    expect(missing.headers.get("content-type")).toContain("application/json");
  });
});
