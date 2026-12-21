import { env } from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { adminCookie, createAdminToken, request } from "./helpers";

const ORIGIN = "https://portfolio.test";
let cookie = "";

beforeAll(async () => {
  cookie = await adminCookie(await createAdminToken());
});

// 1x1 PNG (valid magic bytes and structure).
const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01,
  0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89,
]);

function uploadForm(bytes: Uint8Array, name = "pixel.png", type = "image/png", extra: Record<string, string> = {}) {
  const form = new FormData();
  form.append("file", new File([bytes as unknown as BlobPart], name, { type }));
  for (const [key, value] of Object.entries(extra)) form.append(key, value);
  return form;
}

function upload(form: FormData) {
  return request("/api/admin/media", { method: "POST", cookie, origin: ORIGIN, body: form });
}

function pngWithMarker(marker: string): Uint8Array {
  const base = new Uint8Array(PNG_BYTES);
  const markerBytes = new TextEncoder().encode(marker);
  const out = new Uint8Array(base.length + markerBytes.length);
  out.set(base);
  out.set(markerBytes, base.length);
  return out;
}

describe("media library", () => {
  it("uploads an image, serves it with immutable caching, and deduplicates by hash", async () => {
    const bytes = pngWithMarker("first");
    const first = await upload(uploadForm(bytes, "my photo.png", "image/png", { alt: "A pixel" }));
    expect(first.status).toBe(201);
    const firstBody = (await first.json()) as { item: { id: string; key: string; url: string; mime: string; alt: string }; deduplicated: boolean };
    expect(firstBody.deduplicated).toBe(false);
    expect(firstBody.item.mime).toBe("image/png");
    expect(firstBody.item.alt).toBe("A pixel");
    expect(firstBody.item.key).toMatch(/^[a-f0-9]{16}-my-photo\.png$/);

    // Same content again → deduplicated.
    const second = await upload(uploadForm(bytes, "other-name.png", "image/png"));
    expect(second.status).toBe(200);
    const secondBody = (await second.json()) as { item: { id: string }; deduplicated: boolean };
    expect(secondBody.deduplicated).toBe(true);
    expect(secondBody.item.id).toBe(firstBody.item.id);

    // Serve bytes.
    const served = await request(firstBody.item.url);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(served.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(served.headers.get("x-content-type-options")).toBe("nosniff");
    expect(served.headers.get("etag")).toBe(`"${firstBody.item.key.slice(0, 16)}"`);
    const servedBytes = new Uint8Array(await served.arrayBuffer());
    expect(servedBytes).toEqual(bytes);

    // ETag revalidation returns 304.
    const notModified = await request(firstBody.item.url, {
      headers: { "If-None-Match": served.headers.get("etag")! },
    });
    expect(notModified.status).toBe(304);

    await env.DB.prepare("DELETE FROM media_blobs WHERE media_id = ?").bind(firstBody.item.id).run();
    await env.DB.prepare("DELETE FROM media WHERE id = ?").bind(firstBody.item.id).run();
  });

  it("serves SVG with a sandboxing CSP", async () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"></svg>');
    const res = await upload(uploadForm(svg, "icon.svg", "image/svg+xml"));
    expect(res.status).toBe(201);
    const item = ((await res.json()) as { item: { id: string; url: string } }).item;
    const served = await request(item.url);
    expect(served.headers.get("content-type")).toBe("image/svg+xml");
    expect(served.headers.get("content-security-policy")).toBe(
      "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    );
    await env.DB.prepare("DELETE FROM media_blobs WHERE media_id = ?").bind(item.id).run();
    await env.DB.prepare("DELETE FROM media WHERE id = ?").bind(item.id).run();
  });

  it("rejects type spoofing (text sent as image/png)", async () => {
    const fake = new TextEncoder().encode("this is not an image at all, just text pretending to be a png");
    const res = await upload(uploadForm(fake, "evil.png", "image/png"));
    expect(res.status).toBe(415);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("unsupported_media_type");
  });

  it("rejects files over the 1.5 MB cap", async () => {
    const big = new Uint8Array(1.5 * 1024 * 1024 + 10);
    big.set(PNG_BYTES);
    const res = await upload(uploadForm(big, "big.png", "image/png"));
    expect(res.status).toBe(413);
    const body = (await res.json()) as { error: string; message: string };
    expect(body.error).toBe("file_too_large");
    expect(body.message).toContain("1.5 MB");
  });

  it("blocks uploads at the 300 MB quota", async () => {
    const chunk = 50 * 1024 * 1024;
    for (let i = 0; i < 6; i++) {
      await env.DB.prepare(
        "INSERT INTO media (id, key, filename, mime, size_bytes, alt, sha256, created_at) VALUES (?, ?, 'q.bin', 'image/png', ?, '', ?, ?)"
      )
        .bind(`quota-${i}`, `quotaquotaquota${i}-q.bin`, chunk, `quota-hash-${i}`, Date.now())
        .run();
    }
    try {
      const res = await upload(uploadForm(pngWithMarker("quota-check"), "small.png", "image/png"));
      expect(res.status).toBe(413);
      const body = (await res.json()) as { error: string };
      expect(body.error).toBe("quota_exceeded");
    } finally {
      await env.DB.prepare("DELETE FROM media WHERE id LIKE 'quota-%'").run();
    }
  });

  it("refuses to delete an image that is in use and lists the references", async () => {
    // Upload then use it in a project.
    const created = await upload(uploadForm(pngWithMarker("in-use"), "in-use.png", "image/png"));
    const item = ((await created.json()) as { item: { id: string; url: string } }).item;

    const project = await request("/api/admin/projects", {
      method: "POST",
      cookie,
      origin: ORIGIN,
      json: {
        title: "Uses image",
        description: "d",
        image: item.url,
        details: [],
        stack: [],
        status: "draft",
      },
    });
    const projectItem = ((await project.json()) as { item: { id: number } }).item;

    const refused = await request(`/api/admin/media/${item.id}`, { method: "DELETE", cookie, origin: ORIGIN });
    expect(refused.status).toBe(409);
    const body = (await refused.json()) as {
      error: string;
      references: Array<{ entity: string; id: number; field: string }>;
    };
    expect(body.error).toBe("in_use");
    expect(body.references.some((r) => r.entity === "projects" && r.id === projectItem.id)).toBe(true);

    // Remove the reference, then deletion succeeds.
    await request(`/api/admin/projects/${projectItem.id}`, { method: "DELETE", cookie, origin: ORIGIN });
    const ok = await request(`/api/admin/media/${item.id}`, { method: "DELETE", cookie, origin: ORIGIN });
    expect(ok.status).toBe(200);
    const gone = await request(item.url);
    expect(gone.status).toBe(404);
  });

  it("lists media metadata without blob data", async () => {
    const created = await upload(uploadForm(pngWithMarker("list-me"), "list-me.png", "image/png"));
    const item = ((await created.json()) as { item: { id: string } }).item;
    const res = await request("/api/admin/media", { cookie });
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toContain("media_blobs");
    const body = JSON.parse(text) as { items: Array<Record<string, unknown>>; usedBytes: number; quotaBytes: number };
    expect(body.items.some((m) => m.id === item.id)).toBe(true);
    expect(body.quotaBytes).toBe(300 * 1024 * 1024);
    expect(body.items[0]).not.toHaveProperty("data");
    await request(`/api/admin/media/${item.id}`, { method: "DELETE", cookie, origin: ORIGIN });
  });
});
