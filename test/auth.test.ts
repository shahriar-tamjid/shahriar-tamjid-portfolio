import { describe, expect, it } from "vitest";
import { ADMIN_GITHUB_ID, adminCookie, createAdminToken, createExpiredSession, request } from "./helpers";
import { signValue, SESSION_COOKIE } from "../src/worker/services/session";

type StubResponse = { status: number; body: unknown };

/** Replace global fetch for the duration of a callback (OAuth provider stubs). */
async function withFetchStub<T>(routes: Record<string, StubResponse>, fn: () => Promise<T>): Promise<T> {
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const key = `${url} ${(init?.method ?? "GET").toUpperCase()}`;
    const route = routes[key] ?? routes[url];
    if (!route) return new Response(JSON.stringify({ error: "not_stubbed", url: key }), { status: 500 });
    return new Response(JSON.stringify(route.body), {
      status: route.status,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

const OAUTH_ROUTES: Record<string, StubResponse> = {
  "https://github.com/login/oauth/access_token POST": { status: 200, body: { access_token: "gh-token" } },
};

function loginCookieFor(state: string, verifier: string) {
  return btoa(JSON.stringify({ state, verifier, exp: Date.now() + 60_000 }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

describe("authentication", () => {
  it("rejects unauthenticated admin requests with 401", async () => {
    const res = await request("/api/admin/projects");
    expect(res.status).toBe(401);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe("unauthorised");
  });

  it("accepts a valid admin session", async () => {
    const token = await createAdminToken();
    const res = await request("/api/admin/projects", { cookie: await adminCookie(token) });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: unknown[] };
    expect(body.items.length).toBe(5);
  });

  it("rejects an expired session with 401", async () => {
    const token = await createExpiredSession();
    const res = await request("/api/admin/projects", { cookie: await adminCookie(token) });
    expect(res.status).toBe(401);
  });

  it("rejects a session whose GitHub ID is not the allow-listed one", async () => {
    const token = await createAdminToken("999999");
    const res = await request("/api/admin/projects", { cookie: await adminCookie(token) });
    expect(res.status).toBe(403);
  });

  it("rejects a tampered/unknown session token", async () => {
    const res = await request("/api/admin/projects", { cookie: `${SESSION_COOKIE}=not-a-real-token` });
    expect(res.status).toBe(401);
  });

  it("reports unauthenticated state from /me", async () => {
    const res = await request("/api/auth/me");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ authenticated: false });
  });

  it("returns user info from /me with a valid session", async () => {
    const token = await createAdminToken();
    const res = await request("/api/auth/me", { cookie: await adminCookie(token) });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { authenticated: boolean; user?: { githubId: string } };
    expect(body.authenticated).toBe(true);
    expect(body.user?.githubId).toBe(ADMIN_GITHUB_ID);
  });

  it("rejects state-changing requests with a mismatched Origin (CSRF) with 403", async () => {
    const token = await createAdminToken();
    const res = await request("/api/admin/settings", {
      method: "PUT",
      cookie: await adminCookie(token),
      origin: "https://evil.example",
      json: {
        name: "X",
        firstName: "X",
        role: "X",
        tagline: "",
        bio: "",
        email: "a@b.co",
        availabilityStatus: "",
        heroImage: "/portfolio-pic.jpg",
        navbarImage: "/profile-navbar.jpg",
        metaTitle: "",
        metaDescription: "",
      },
    });
    expect(res.status).toBe(403);
  });

  it("accepts state-changing requests with the matching Origin", async () => {
    const token = await createAdminToken();
    const res = await request("/api/admin/copy", {
      method: "PUT",
      cookie: await adminCookie(token),
      origin: "https://portfolio.test",
      json: { values: { "nav.contact": "Contact" } },
    });
    expect(res.status).toBe(200);
  });

  it("logout invalidates the session", async () => {
    const token = await createAdminToken();
    const cookie = await adminCookie(token);
    const logout = await request("/api/auth/logout", { method: "POST", cookie, origin: "https://portfolio.test" });
    expect(logout.status).toBe(200);
    const after = await request("/api/admin/projects", { cookie });
    expect(after.status).toBe(401);
  });

  it("redirects the login endpoint to GitHub with PKCE and state", async () => {
    const res = await request("/api/auth/github/login");
    expect(res.status).toBe(302);
    const location = res.headers.get("location") ?? "";
    const url = new URL(location);
    expect(url.origin).toBe("https://github.com");
    expect(url.searchParams.get("scope")).toBe("read:user");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("state")).toBeTruthy();
    expect(res.headers.get("set-cookie")).toContain("admin_oauth_state=");
  });

  it("rejects a GitHub account that is not the allow-listed admin", async () => {
    const state = "state-wrong-user";
    const verifier = "verifier-wrong-user";
    const signed = await signValue(loginCookieFor(state, verifier), "test-session-secret");
    const routes: Record<string, StubResponse> = {
      ...OAUTH_ROUTES,
      "https://api.github.com/user GET": {
        status: 200,
        body: { id: 42, login: "someone-else", avatar_url: null },
      },
    };
    const res = await withFetchStub(routes, () =>
      request(`/api/auth/github/callback?code=abc&state=${state}`, {
        headers: { Cookie: `admin_oauth_state=${signed}` },
      })
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://portfolio.test/admin/login?error=not_authorised");
    // No session cookie was issued.
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).not.toContain("admin_session=");
  });

  it("creates a session for the allow-listed GitHub numeric ID", async () => {
    const state = "state-good-user";
    const verifier = "verifier-good-user";
    const signed = await signValue(loginCookieFor(state, verifier), "test-session-secret");
    const routes: Record<string, StubResponse> = {
      ...OAUTH_ROUTES,
      "https://api.github.com/user GET": {
        status: 200,
        body: { id: Number(ADMIN_GITHUB_ID), login: "tamjid", avatar_url: "https://x/y.png" },
      },
    };
    const res = await withFetchStub(routes, () =>
      request(`/api/auth/github/callback?code=abc&state=${state}`, {
        headers: { Cookie: `admin_oauth_state=${signed}` },
      })
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://portfolio.test/admin");
    const setCookie = res.headers.get("set-cookie") ?? "";
    const tokenMatch = /admin_session=([^;]+)/.exec(setCookie);
    expect(tokenMatch).toBeTruthy();
    const me = await request("/api/auth/me", { cookie: `${SESSION_COOKIE}=${tokenMatch![1]}` });
    const body = (await me.json()) as { authenticated: boolean; user?: { githubId: string } };
    expect(body.authenticated).toBe(true);
    expect(body.user?.githubId).toBe(ADMIN_GITHUB_ID);
  });

  it("rejects a callback with an invalid state", async () => {
    const res = await request("/api/auth/github/callback?code=abc&state=wrong");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("/admin/login?error=");
  });

  it("unknown API routes return JSON 404, not HTML", async () => {
    const res = await request("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toContain("application/json");
  });
});
