import { desc, eq, sql } from "drizzle-orm";
import { createDb } from "../db/client";
import * as t from "../db/schema";
import type { AuditEntryDTO } from "@shared/schemas";

/** Append an audit log row (who changed what, when). */
export async function writeAudit(
  d1: D1Database,
  entry: { action: string; entity: string; entityId?: string | number | null; githubId?: string | null }
): Promise<void> {
  const db = createDb(d1);
  await db.insert(t.auditLog).values({
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId === undefined || entry.entityId === null ? null : String(entry.entityId),
    githubId: entry.githubId ?? null,
  });
}

/** Latest audit entries for the dashboard. */
export async function recentAudit(d1: D1Database, limit = 10): Promise<AuditEntryDTO[]> {
  const db = createDb(d1);
  const rows = await db.select().from(t.auditLog).orderBy(desc(t.auditLog.id)).limit(limit);
  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    entity: row.entity,
    entityId: row.entityId,
    githubId: row.githubId,
    createdAt: row.createdAt.getTime(),
  }));
}

/** Next free position for a table with a `position` column (0 when empty). */
export async function nextPosition(d1: D1Database, table: "projects" | "services" | "store_items" | "blog_posts" | "socials" | "nav_items" | "tech_logos"): Promise<number> {
  const row = await d1.prepare(`SELECT COALESCE(MAX(position) + 1, 0) AS next FROM ${table}`).first<{ next: number }>();
  return row?.next ?? 0;
}

/** Compact positions 0..n-1 for a table (called after delete/reorder). */
export async function compactPositions(d1: D1Database, table: string): Promise<void> {
  await d1.exec(
    `UPDATE ${table} SET position = (SELECT COUNT(*) FROM ${table} AS t2 WHERE t2.position < ${table}.position OR (t2.position = ${table}.position AND t2.rowid < ${table}.rowid))`
  );
}

/** Normalise positions to 0..n-1 in the given ID order using one D1 batch. */
export async function applyOrder(d1: D1Database, table: string, ids: number[]): Promise<void> {
  // Validate that the IDs are exactly the current rows of the table.
  const existing = await d1.prepare(`SELECT id FROM ${table}`).all<{ id: number }>();
  const existingIds = new Set((existing.results ?? []).map((row) => row.id));
  if (existingIds.size !== ids.length || ids.some((id) => !existingIds.has(id))) {
    throw new Error("reorder_ids_mismatch");
  }
  const statements = ids.map((id, index) =>
    d1.prepare(`UPDATE ${table} SET position = ? WHERE id = ?`).bind(index, id)
  );
  await d1.batch(statements);
}

/** Small helper to count rows. */
export async function countRows(d1: D1Database, table: string, where?: string): Promise<number> {
  const row = await d1
    .prepare(`SELECT COUNT(*) AS n FROM ${table}${where ? ` WHERE ${where}` : ""}`)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

export const sqlCount = sql;
export { eq as eqOp };
