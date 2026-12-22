import { test, expect, type APIRequestContext } from "@playwright/test";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { addAdminSessionCookie } from "./helpers";

/**
 * Admin CMS end-to-end tests.
 *
 * The suite signs in through a test-only helper script that inserts a session
 * row into the local D1 database (no bypass exists in Worker code). Every test
 * restores the content it changes, so the public visual suite is unaffected.
 */

const BASE_URL = process.env.E2E_BASE_URL ?? `http://127.0.0.1:${process.env.E2E_PORT ?? 4173}`;
const TSX_CLI = path.join(process.cwd(), "node_modules", "tsx", "dist", "cli.mjs");

interface TestSession {
  token: string;
  cookie: string;
  cookieName: string;
  githubId: string;
}

function createTestSession(githubId?: string): TestSession {
  const args = [TSX_CLI, "scripts/create-test-session.ts", "--json"];
  if (githubId) args.push("--github-id", githubId);
  const out = execFileSync(process.execPath, args, { encoding: "utf8", cwd: process.cwd() });
  const line = out
    .split(/\r?\n/)
    .map((item) => item.trim())
    .reverse()
    .find((item) => item.startsWith("{"));
  if (!line) throw new Error(`create-test-session did not return JSON: ${out}`);
  return JSON.parse(line) as TestSession;
}

// Valid 1x1 transparent PNG used for upload tests.
const PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

interface AdminProject {
  id: number;
  slug: string;
  title: string;
  description: string;
  image: string;
  badge: string | null;
  details: string[];
  stack: string[];
  liveUrl: string | null;
  status: "draft" | "published";
}

interface AdminBlogPost {
  id: number;
  slug: string;
  title: string;
  description: string;
  publishedOn: string;
  image: string;
  tag: string | null;
  badge: string | null;
  content: string[];
  status: "draft" | "published";
}

interface AdminMedia {
  id: string;
  key: string;
  filename: string;
  url: string;
}

interface AdminSettings {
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

test.describe("admin CMS", () => {
  // playwright.config.ts ignores this file in the mobile and tablet projects.
  test.describe.configure({ mode: "serial" });

  let session: TestSession;

  test.beforeAll(() => {
    session = createTestSession();
  });

  test.beforeEach(async ({ context }) => {
    await addAdminSessionCookie(context, BASE_URL, session);
  });

  async function api<T>(
    request: APIRequestContext,
    method: "GET" | "POST" | "PUT" | "DELETE",
    url: string,
    data?: unknown,
    cookie: string = session.cookie
  ): Promise<{ status: number; body: T }> {
    const response = await request.fetch(url, {
      method,
      headers: { Cookie: cookie, Origin: BASE_URL },
      data,
    });
    const text = await response.text();
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
    return { status: response.status(), body: body as T };
  }

  test("edits site settings and the change appears on the public home page", async ({ page, request }) => {
    const current = await api<{ item: AdminSettings }>(request, "GET", "/api/admin/settings");
    expect(current.status).toBe(200);
    const original = current.body.item;
    const newStatus = `Available — E2E ${Date.now()}`;

    try {
      await page.goto("/admin/settings");
      await expect(page.getByRole("heading", { name: "Site settings" })).toBeVisible();
      await page.getByLabel("Availability status").fill(newStatus);
      await page.locator('form[aria-label="Site settings"]').getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByText("Site settings saved.")).toBeVisible();

      await page.goto("/");
      await expect(page.getByText(newStatus)).toBeVisible();
    } finally {
      const restore = await api(request, "PUT", "/api/admin/settings", original);
      expect(restore.status).toBe(200);
    }
  });

  test("creates a draft project (hidden publicly), then publishes it", async ({ page, request }) => {
    const stamp = Date.now();
    const slug = `e2e-project-${stamp}`;
    const title = `E2E Project ${stamp}`;

    try {
      await page.goto("/admin/projects/new");
      await page.locator("#project-title").fill(title);
      await page.locator("#project-slug").fill(slug);
      await page.locator("#project-description").fill("Created by the admin E2E test.");
      await page.locator("#project-image").fill("/post_img.webp");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByText("Project saved.")).toBeVisible();

      // Draft is absent from the public site.
      await page.goto(`/projects/${slug}`);
      await expect(page.getByRole("heading", { name: "Project not found" })).toBeVisible();

      // Publish from the list.
      await page.goto("/admin/projects");
      const row = page.locator('[role="listitem"]').filter({ hasText: title });
      await expect(row).toBeVisible();
      await row.getByRole("button", { name: "Publish" }).click();
      await expect(page.getByText("Published.")).toBeVisible();

      // Now the detail page is live.
      await page.goto(`/projects/${slug}`);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    } finally {
      const list = await api<{ items: AdminProject[] }>(request, "GET", "/api/admin/projects");
      const created = list.body.items.find((item) => item.slug === slug);
      if (created) {
        const removed = await api(request, "DELETE", `/api/admin/projects/${created.id}`);
        expect(removed.status).toBe(200);
      }
    }
  });

  test("reorders projects with the keyboard and the public order changes", async ({ page, request }) => {
    const list = await api<{ items: AdminProject[] }>(request, "GET", "/api/admin/projects");
    const original = list.body.items;
    expect(original.length).toBeGreaterThan(1);
    const originalIds = original.map((item) => item.id);
    const first = original[0];
    const second = original[1];

    try {
      await page.goto("/admin/projects");
      const handles = page.locator('[role="list"] [role="listitem"] button.admin-handle');
      await expect(handles.first()).toBeVisible();
      await handles.first().focus();
      await page.keyboard.press("Space");
      await page.waitForTimeout(250);
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(250);
      await page.keyboard.press("Space");
      await expect(page.getByText("Order saved.")).toBeVisible({ timeout: 8000 });

      await page.goto("/projects");
      await expect(page.getByRole("heading", { name: first.title })).toBeVisible();
      const text = await page.locator("main").innerText();
      expect(text.indexOf(second.title)).toBeLessThan(text.indexOf(first.title));
    } finally {
      const restore = await api(request, "PUT", "/api/admin/projects/reorder", { ids: originalIds });
      expect(restore.status).toBe(200);
    }
  });

  test("uploads an image, uses it on a blog post, and refuses to delete it while in use", async ({
    page,
    request,
  }) => {
    const posts = await api<{ items: AdminBlogPost[] }>(request, "GET", "/api/admin/blog");
    const post = posts.body.items.find((item) => item.slug === "demo-post-1");
    expect(post).toBeTruthy();
    if (!post) return;

    let uploaded: AdminMedia | undefined;

    try {
      // 1. Upload through the media library (client optimiser runs in the browser).
      await page.goto("/admin/media");
      await page.locator("#admin-upload-input").setInputFiles({
        name: "e2e-upload.png",
        mimeType: "image/png",
        buffer: PNG_BYTES,
      });
      await expect(page.getByRole("button", { name: "Upload image" })).toBeVisible({ timeout: 15000 });
      await expect(page.getByText(/B →|Kept as-is/)).toBeVisible();
      await page.getByRole("button", { name: "Upload image" }).click();
      await expect(page.getByText("Image uploaded.")).toBeVisible({ timeout: 15000 });

      const mediaList = await api<{ items: AdminMedia[] }>(request, "GET", "/api/admin/media");
      uploaded = mediaList.body.items.find((item) => item.filename.startsWith("e2e-upload"));
      expect(uploaded, "uploaded media should be listed").toBeTruthy();
      if (!uploaded) return;

      // 2. Select it in the blog post editor and save.
      await page.goto(`/admin/blog/${post.id}`);
      await page.getByRole("button", { name: "Choose image" }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByText(uploaded.filename)).toBeVisible();
      await dialog.getByText(uploaded.filename).click();
      await expect(page.getByText("Image selected.")).toBeVisible();
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByText(/Blog post saved/)).toBeVisible();

      // 3. The image appears on the public blog post.
      await page.goto("/blog/demo-post-1");
      await expect(page.locator(`img[src="${uploaded.url}"]`).first()).toBeVisible();

      // 4. Deleting the in-use image is refused with the list of references.
      await page.goto("/admin/media");
      const card = page.locator("article").filter({ hasText: uploaded.filename });
      await card.getByRole("button", { name: "Delete" }).click();
      const confirm = page.getByRole("dialog");
      await confirm.getByRole("button", { name: "Delete" }).click();
      await expect(page.getByRole("heading", { name: "Image is in use" })).toBeVisible();
      await expect(page.getByText(/blog_posts/)).toBeVisible();
      await page.getByRole("button", { name: "Close", exact: true }).click();

      // 5. Restore the post; then the delete succeeds.
      const restorePost = await api(request, "PUT", `/api/admin/blog/${post.id}`, {
        slug: post.slug,
        title: post.title,
        description: post.description,
        publishedOn: post.publishedOn,
        image: post.image,
        tag: post.tag ?? undefined,
        badge: post.badge ?? undefined,
        content: post.content,
        status: post.status,
      });
      expect(restorePost.status).toBe(200);

      const remove = await api(request, "DELETE", `/api/admin/media/${uploaded.id}`);
      expect(remove.status).toBe(200);
      uploaded = undefined;
    } finally {
      if (uploaded) {
        await api(request, "PUT", `/api/admin/blog/${post.id}`, {
          slug: post.slug,
          title: post.title,
          description: post.description,
          publishedOn: post.publishedOn,
          image: post.image,
          tag: post.tag ?? undefined,
          badge: post.badge ?? undefined,
          content: post.content,
          status: post.status,
        });
        await api(request, "DELETE", `/api/admin/media/${uploaded.id}`);
      }
    }
  });

  test("edits page copy and the public heading changes", async ({ page, request }) => {
    const copy = await api<{ values: Record<string, string>; defaults: Record<string, string> }>(
      request,
      "GET",
      "/api/admin/copy"
    );
    const key = "home.projects.heading";
    const original = copy.body.values[key] ?? copy.body.defaults[key];
    const next = `Featured E2E ${Date.now()}`;

    try {
      await page.goto("/admin/copy");
      const field = page.locator(`[id="copy-${key}"]`);
      await expect(field).toBeVisible();
      await field.fill(next);
      await page.getByRole("button", { name: "Save all copy" }).click();
      await expect(page.getByText("Page copy saved.")).toBeVisible();

      await page.goto("/");
      await expect(page.getByRole("heading", { name: next })).toBeVisible();
    } finally {
      const restore = await api(request, "PUT", "/api/admin/copy", { values: { [key]: original } });
      expect(restore.status).toBe(200);
    }
  });

  test("logs out and the admin UI becomes inaccessible", async ({ page, request }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.goto("/admin/projects");
    await expect(page).toHaveURL(/\/admin\/login/);

    const anonymous = await api<{ error: string }>(request, "GET", "/api/admin/projects", undefined, "");
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error).toBe("unauthorised");
  });

  test("a non-admin GitHub account cannot call admin APIs", async ({ request }) => {
    const other = createTestSession("999000");
    const response = await api<{ error: string }>(request, "GET", "/api/admin/projects", undefined, other.cookie);
    expect(response.status).toBe(403);

    const me = await api<{ authenticated: boolean }>(request, "GET", "/api/auth/me", undefined, other.cookie);
    expect(me.status).toBe(200);
    expect(me.body.authenticated).toBe(false);
  });
});
