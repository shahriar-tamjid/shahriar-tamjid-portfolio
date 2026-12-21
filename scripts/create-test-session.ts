/**
 * Test-only helper: insert an admin session row into the LOCAL D1 database
 * and print the cookie. Used by the Playwright admin E2E suite so tests can
 * sign in without GitHub OAuth. The Worker has no bypass route or flag.
 *
 * Usage:
 *   npx tsx scripts/create-test-session.ts            # prints: admin_session=<token>
 *   npx tsx scripts/create-test-session.ts --json     # prints JSON { token, cookie, githubId }
 *   npx tsx scripts/create-test-session.ts --github-id 999
 */
import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

function readDevVar(name: string): string | undefined {
  const file = path.join(process.cwd(), ".dev.vars");
  if (!existsSync(file)) return undefined;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    if (trimmed.slice(0, index).trim() === name) {
      return trimmed
        .slice(index + 1)
        .trim()
        .replace(/^["']|["']$/g, "");
    }
  }
  return undefined;
}

function argValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index >= 0) return process.argv[index + 1];
  const prefixed = process.argv.find((arg) => arg.startsWith(`${name}=`));
  return prefixed ? prefixed.slice(name.length + 1) : undefined;
}

const githubId = argValue("--github-id") ?? process.env.ADMIN_GITHUB_ID ?? readDevVar("ADMIN_GITHUB_ID") ?? "1";
const token = randomBytes(32).toString("base64url");
const tokenHash = createHash("sha256").update(token).digest("hex");
const now = Date.now();
const expiresAt = now + 7 * 24 * 60 * 60 * 1000;

const sql =
  `INSERT INTO sessions (id, token_hash, github_id, github_login, avatar_url, expires_at, created_at) ` +
  `VALUES ('${randomUUID()}', '${tokenHash}', '${githubId.replace(/'/g, "''")}', 'test-admin', NULL, ${expiresAt}, ${now});`;

const wranglerCli = path.join(process.cwd(), "node_modules", "wrangler", "bin", "wrangler.js");
execFileSync(process.execPath, [wranglerCli, "d1", "execute", "portfolio-db", "--local", "--command", sql], {
  stdio: ["ignore", "pipe", "pipe"],
});

const cookie = `admin_session=${token}`;
if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ token, cookie, githubId }));
} else {
  console.log(cookie);
}
