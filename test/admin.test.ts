import { env } from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { adminCookie, createAdminToken } from "./helpers";
import { request } from "./helpers";

const ORIGIN = "https://portfolio.test";
let cookie = "";

beforeAll(async () => {
  cookie = await adminCookie(await createAdminToken());
});

function api(path: string, init: RequestInit & { json?: unknown } = {}) {
  return request(path, {
    ...init,
    cookie,
    origin: ORIGIN,
  });
}

describe("admin projects API", () => {
  it("lists projects with admin fields", async () => {
    const res = await api("/api/admin/projects");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: Array<{ slug: string; status: string }> };
    expect(body.items.length).toBe(5);
    expect(body.items[0].slug).toBe("demo-project-1");
    expect(body.items[0].status).toBe("published");
  });

  it("creates a draft, publishes it, and updates it", async () => {
    const create = await api("/api/admin/projects", {
      method: "POST",
      json: {
        title: "Test Project",
        description: "A test project description",
        image: "/post_img.webp",
        details: ["one", "two"],
        stack: ["React"],
        status: "draft",
      },
    });
    expect(create.status).toBe(201);
    const created = ((await create.json()) as { item: { id: number; slug: string; status: string } }).item;
    expect(created.slug).toBe("test-project");
    expect(created.status).toBe("draft");

    // Draft is not public.
    const pub1 = (await (await request("/api/public/bootstrap")).json()) as { projects: Array<{ slug: string }> };
    expect(pub1.projects.some((p) => p.slug === "test-project")).toBe(false);

    // Publish.
    const publish = await api(`/api/admin/projects/${created.id}/status`, {
      method: "PUT",
      json: { status: "published" },
    });
    expect(publish.status).toBe(200);

    const pub2 = (await (await request("/api/public/bootstrap")).json()) as {
      projects: Array<{ slug: string; details: string[] }>;
    };
    const published = pub2.projects.find((p) => p.slug === "test-project");
    expect(published).toBeTruthy();
    expect(published!.details).toEqual(["one", "two"]);

    // Update slug (editable).
    const update = await api(`/api/admin/projects/${created.id}`, {
      method: "PUT",
      json: {
        slug: "renamed-project",
        title: "Renamed project",
        description: "Updated",
        image: "/post_img.webp",
        details: [],
        stack: [],
        status: "published",
      },
    });
    expect(update.status).toBe(200);
    const updated = ((await update.json()) as { item: { slug: string; title: string } }).item;
    expect(updated.slug).toBe("renamed-project");
    expect(updated.title).toBe("Renamed project");

    // Delete and check positions are compacted without holes.
    const del = await api(`/api/admin/projects/${created.id}`, { method: "DELETE" });
    expect(del.status).toBe(200);
    const rows = await env.DB.prepare("SELECT position FROM projects ORDER BY position ASC").all<{ position: number }>();
    const positions = (rows.results ?? []).map((r) => r.position);
    expect(positions).toEqual(positions.map((_, i) => i));
  });

  it("returns field-level validation errors", async () => {
    const res = await api("/api/admin/projects", {
      method: "POST",
      json: { title: "", description: "", image: "not-a-path", details: [], stack: [] },
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string; fields: Record<string, string[]> };
    expect(body.error).toBe("validation_failed");
    expect(body.fields.title).toBeDefined();
    expect(body.fields.description).toBeDefined();
    expect(body.fields.image).toBeDefined();
  });

  it("generates a unique slug with a suffix on collision", async () => {
    const payload = {
      title: "Demo Project 1",
      description: "dupe attempt",
      image: "/post_img.webp",
      details: [],
      stack: [],
      status: "draft",
    };
    const first = await api("/api/admin/projects", { method: "POST", json: payload });
    const second = await api("/api/admin/projects", { method: "POST", json: payload });
    const a = ((await first.json()) as { item: { id: number; slug: string } }).item;
    const b = ((await second.json()) as { item: { id: number; slug: string } }).item;
    expect(a.slug).toBe("demo-project-1-2");
    expect(b.slug).toBe("demo-project-1-3");
    await api(`/api/admin/projects/${a.id}`, { method: "DELETE" });
    await api(`/api/admin/projects/${b.id}`, { method: "DELETE" });
  });

  it("reorders projects in one transaction", async () => {
    const list = ((await (await api("/api/admin/projects")).json()) as { items: Array<{ id: number }> }).items;
    const originalIds = list.map((i) => i.id);
    const reversed = [...originalIds].reverse();
    const res = await api("/api/admin/projects/reorder", { method: "PUT", json: { ids: reversed } });
    expect(res.status).toBe(200);

    const publicBody = (await (await request("/api/public/bootstrap")).json()) as {
      projects: Array<{ id: number }>;
    };
    expect(publicBody.projects.map((p) => p.id)).toEqual(reversed);

    // Restore.
    await api("/api/admin/projects/reorder", { method: "PUT", json: { ids: originalIds } });
  });

  it("rejects a reorder list that does not match the current items", async () => {
    const res = await api("/api/admin/projects/reorder", { method: "PUT", json: { ids: [1, 2, 3] } });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("reorder_failed");
  });

  it("duplicates a project as a draft", async () => {
    const list = ((await (await api("/api/admin/projects")).json()) as { items: Array<{ id: number }> }).items;
    const res = await api(`/api/admin/projects/${list[0].id}/duplicate`, { method: "POST" });
    expect(res.status).toBe(201);
    const item = ((await res.json()) as { item: { id: number; status: string; slug: string } }).item;
    expect(item.status).toBe("draft");
    expect(item.slug).toContain("-copy");
    await api(`/api/admin/projects/${item.id}`, { method: "DELETE" });
  });

  it("writes an audit log row for mutations", async () => {
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM audit_log WHERE entity = 'projects'").first<{ n: number }>();
    expect(row?.n ?? 0).toBeGreaterThan(0);
  });
});

describe("admin services, store and blog APIs", () => {
  it("creates a service", async () => {
    const res = await api("/api/admin/services", {
      method: "POST",
      json: { title: "New service", description: "desc", icon: "terminal", status: "published" },
    });
    expect(res.status).toBe(201);
    const item = ((await res.json()) as { item: { id: number } }).item;
    await api(`/api/admin/services/${item.id}`, { method: "DELETE" });
  });

  it("validates that affiliate_url is http(s)", async () => {
    const res = await api("/api/admin/store", {
      method: "POST",
      json: {
        title: "Bad item",
        description: "desc",
        price: "$1",
        oldPrice: "",
        image: "/itemPreview.webp",
        affiliateUrl: "javascript:alert(1)",
        status: "draft",
      },
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as { fields: Record<string, string[]> };
    expect(body.fields.affiliateUrl).toBeDefined();
  });

  it("creates a blog post with paragraphs and validates the date", async () => {
    const bad = await api("/api/admin/blog", {
      method: "POST",
      json: {
        title: "Post",
        description: "desc",
        publishedOn: "Sep 10 2022",
        image: "/post_img.webp",
        content: [],
        status: "draft",
      },
    });
    expect(bad.status).toBe(400);

    const good = await api("/api/admin/blog", {
      method: "POST",
      json: {
        title: "Post",
        description: "desc",
        publishedOn: "2026-01-05",
        image: "/post_img.webp",
        content: ["first", "second"],
        status: "published",
      },
    });
    expect(good.status).toBe(201);
    const item = ((await good.json()) as { item: { id: number; slug: string } }).item;
    const pub = (await (await request("/api/public/bootstrap")).json()) as {
      blogPosts: Array<{ slug: string; content: string[]; publishedOn: string }>;
    };
    const found = pub.blogPosts.find((p) => p.slug === item.slug);
    expect(found?.content).toEqual(["first", "second"]);
    expect(found?.publishedOn).toBe("2026-01-05");
    await api(`/api/admin/blog/${item.id}`, { method: "DELETE" });
  });
});

describe("admin settings, copy and CV APIs", () => {
  it("updates site settings and reflects them in the public payload", async () => {
    const current = ((await (await api("/api/admin/settings")).json()) as { item: Record<string, string> }).item;
    const res = await api("/api/admin/settings", {
      method: "PUT",
      json: { ...current, tagline: "Updated tagline for tests" },
    });
    expect(res.status).toBe(200);
    const pub = (await (await request("/api/public/bootstrap")).json()) as {
      settings: { tagline: string };
    };
    expect(pub.settings.tagline).toBe("Updated tagline for tests");
    // Restore.
    await api("/api/admin/settings", { method: "PUT", json: current });
  });

  it("updates page copy and ignores unknown keys", async () => {
    const res = await api("/api/admin/copy", {
      method: "PUT",
      json: { values: { "home.projects.heading": "Selected work", "unknown.key": "ignored" } },
    });
    expect(res.status).toBe(200);
    const pub = (await (await request("/api/public/bootstrap")).json()) as { copy: Record<string, string> };
    expect(pub.copy["home.projects.heading"]).toBe("Selected work");
    expect(pub.copy["unknown.key"]).toBeUndefined();
    // Restore.
    await api("/api/admin/copy", { method: "PUT", json: { values: { "home.projects.heading": "Featured projects" } } });
  });

  it("adds, reorders and deletes CV skills", async () => {
    const create = await api("/api/admin/cv/skills", { method: "POST", json: { name: "Zig" } });
    expect(create.status).toBe(201);
    const item = ((await create.json()) as { item: { id: number } }).item;
    const cv = ((await (await api("/api/admin/cv")).json()) as { skills: Array<{ id: number; name: string }> }).skills;
    expect(cv.some((s) => s.name === "Zig")).toBe(true);

    const reversed = [...cv].reverse().map((s) => s.id);
    const reorder = await api("/api/admin/cv/skills/reorder", { method: "PUT", json: { ids: reversed } });
    expect(reorder.status).toBe(200);
    const pub = (await (await request("/api/public/bootstrap")).json()) as { cv: { skills: Array<{ id: number }> } };
    expect(pub.cv.skills.map((s) => s.id)).toEqual(reversed);

    await api(`/api/admin/cv/skills/${item.id}`, { method: "DELETE" });
    // Restore original order.
    const current = ((await (await api("/api/admin/cv")).json()) as { skills: Array<{ id: number }> }).skills;
    const original = [...current].reverse().map((s) => s.id);
    await api("/api/admin/cv/skills/reorder", { method: "PUT", json: { ids: original } });
  });

  it("returns dashboard counts and media usage", async () => {
    const res = await api("/api/admin/dashboard");
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      counts: Record<string, number>;
      drafts: Record<string, number>;
      media: { usedBytes: number; quotaBytes: number; count: number };
      recentAudit: unknown[];
    };
    expect(body.counts.projects).toBe(5);
    expect(body.media.quotaBytes).toBe(300 * 1024 * 1024);
    expect(body.recentAudit.length).toBeGreaterThan(0);
  });
});
