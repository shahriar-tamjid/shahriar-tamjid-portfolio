/** Cloudflare Workers bindings and request variables. */
export interface Env {
  /** D1 database (content, media metadata + blobs, sessions, audit log). */
  DB: D1Database;
  /** Static assets binding, used to serve /admin HTML with security headers. */
  ASSETS: Fetcher;
  /** GitHub OAuth App client ID (public). */
  GITHUB_CLIENT_ID: string;
  /** GitHub OAuth App client secret (secret). */
  GITHUB_CLIENT_SECRET: string;
  /** Numeric GitHub user ID of the only account allowed into /admin. */
  ADMIN_GITHUB_ID: string;
  /** Signing secret for the OAuth state cookie (secret). */
  SESSION_SECRET: string;
  /** Public origin of the site, e.g. https://example.workers.dev (no trailing slash). */
  PUBLIC_ORIGIN: string;
}

/** Authenticated admin user attached to the request by the auth middleware. */
export interface AdminUser {
  sessionId: string;
  githubId: string;
  githubLogin: string;
  avatarUrl: string | null;
}

export interface Variables {
  adminUser?: AdminUser;
}

export type AppEnv = { Bindings: Env; Variables: Variables };
