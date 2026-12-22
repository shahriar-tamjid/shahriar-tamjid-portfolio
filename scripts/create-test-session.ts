/**
 * Test-only helper: insert an admin session row into the LOCAL D1 database
 * and print the cookie. Used by the Playwright admin E2E suite so tests can
 * sign in without GitHub OAuth. The Worker has no bypass route or flag.
 *
 * The cookie name and the allowed GitHub ID are resolved with the same
 * precedence the Worker uses: `.dev.vars` overrides `wrangler.jsonc` vars.
 * This keeps the suite working both locally (with a `.dev.vars` file) and in
 * CI (without one, where the production `__Host-` cookie name applies).
 *
 * Usage:
 *   npx tsx scripts/create-test-session.ts            # prints: admin_session=<token>
 *   npx tsx scripts/create-test-session.ts --json     # prints JSON { token, cookie, cookieName, githubId }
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

/** Read a non-secret var from wrangler.jsonc (JSONC: strips comments safely). */
function readWranglerVar(name: string): string | undefined {
  const file = path.join(process.cwd(), "wrangler.jsonc");
  if (!existsSync(file)) return undefined;
  const raw = readFileSync(file, "utf8");
  const withoutComments = raw.replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (match, string: string) =>
    string ? string : ""
  );
  try {
    const config = JSON.parse(withoutComments) as { vars?: Record<string, string> };
    return config.vars?.[name];
  } catch {
    return undefined;
  }
}

function readVar(name: string): string | undefined {
  return process.env[name] ?? readDevVar(name) ?? readWranglerVar(name);
}

function argValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index >= 0) return process.argv[index + 1];
  const prefixed = process.argv.find((arg) => arg.startsWith(`${name}=`));
  return prefixed ? prefixed.slice(name.length + 1) : undefined;
}

/** Same rule as the Worker: local origins use `admin_session`, others `__Host-`. */
function sessionCookieName(publicOrigin: string): string {
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)/.test(publicOrigin);
  return isLocal ? "admin_session" : "__Host-admin_session";
}

const githubId = argValue("--github-id") ?? readVar("ADMIN_GITHUB_ID") ?? "1";
const cookieName = sessionCookieName(readVar("PUBLIC_ORIGIN") ?? "");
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

const cookie = `${cookieName}=${token}`;
if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ token, cookie, cookieName, githubId }));
} else {
  console.log(cookie);
}
