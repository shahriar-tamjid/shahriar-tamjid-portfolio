import { and, eq, lt } from "drizzle-orm";
import { createDb } from "../db/client";
import * as t from "../db/schema";

export const SESSION_COOKIE = "__Host-admin_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days (sliding)
export const STATE_COOKIE = "admin_oauth_state";
export const STATE_TTL_SECONDS = 600;

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function randomToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/** Constant-time-ish comparison for short strings (HMAC signatures). */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/** Sign a payload string with HMAC-SHA256 and return `<payload>.<signature>`. */
export async function signValue(payload: string, secret: string): Promise<string> {
  const key = await hmacKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

/** Verify a signed value and return the payload, or null if invalid. */
export async function verifySignedValue(signed: string, secret: string): Promise<string | null> {
  const index = signed.lastIndexOf(".");
  if (index <= 0) return null;
  const payload = signed.slice(0, index);
  const signature = signed.slice(index + 1);
  const key = await hmacKey(secret);
  const expected = toBase64Url(
    new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)))
  );
  return safeEqual(signature, expected) ? payload : null;
}

/** Create a new session row and return the raw (unhashed) token. */
export async function createSession(
  d1: D1Database,
  user: { githubId: string; githubLogin: string; avatarUrl: string | null }
): Promise<{ token: string; expiresAt: Date }> {
  const db = createDb(d1);
  const token = randomToken(32);
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  await db.insert(t.sessions).values({
    id: crypto.randomUUID(),
    tokenHash,
    githubId: user.githubId,
    githubLogin: user.githubLogin,
    avatarUrl: user.avatarUrl,
    expiresAt,
    createdAt: now,
  });
  return { token, expiresAt };
}

/** Look up a session by raw token; returns null if missing or expired. */
export async function findValidSession(d1: D1Database, token: string) {
  const db = createDb(d1);
  const tokenHash = await sha256Hex(token);
  const rows = await db.select().from(t.sessions).where(eq(t.sessions.tokenHash, tokenHash)).limit(1);
  const session = rows[0];
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) return null;
  return session;
}

/** Sliding expiry: extend a session to 7 days from now (at most once per hour). */
export async function touchSession(d1: D1Database, sessionId: string, currentExpiry: Date): Promise<Date> {
  const oneHour = 60 * 60 * 1000;
  if (currentExpiry.getTime() - Date.now() > SESSION_TTL_MS - oneHour) {
    return currentExpiry;
  }
  const db = createDb(d1);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.update(t.sessions).set({ expiresAt }).where(eq(t.sessions.id, sessionId));
  return expiresAt;
}

export async function deleteSession(d1: D1Database, token: string): Promise<void> {
  const db = createDb(d1);
  const tokenHash = await sha256Hex(token);
  await db.delete(t.sessions).where(eq(t.sessions.tokenHash, tokenHash));
}

export async function deleteSessionById(d1: D1Database, sessionId: string): Promise<void> {
  const db = createDb(d1);
  await db.delete(t.sessions).where(eq(t.sessions.id, sessionId));
}

/** Remove expired sessions (called opportunistically on login). */
export async function pruneExpiredSessions(d1: D1Database): Promise<void> {
  const db = createDb(d1);
  await db.delete(t.sessions).where(and(lt(t.sessions.expiresAt, new Date())));
}

/** Parse a cookie header into a name -> value map. */
export function parseCookies(header: string | null | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (name) result[name] = decodeURIComponent(value);
  }
  return result;
}
