import { applyD1Migrations, env } from "cloudflare:test";
import { beforeAll } from "vitest";
import { buildSeedStatements } from "../scripts/seed-sql";

declare module "cloudflare:test" {
  interface ProvidedEnv {
    DB: D1Database;
    TEST_MIGRATIONS: D1Migration[];
    ASSETS: Fetcher;
    GITHUB_CLIENT_ID: string;
    GITHUB_CLIENT_SECRET: string;
    ADMIN_GITHUB_ID: string;
    SESSION_SECRET: string;
    PUBLIC_ORIGIN: string;
  }
}

/** Apply migrations, then seed the original content, once per test worker. */
beforeAll(async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  for (const statement of buildSeedStatements()) {
    await env.DB.prepare(statement).run();
  }
});
