#!/usr/bin/env bash
# Export the remote D1 database to a dated .sql file in backups/.
#
# Usage:
#   ./scripts/backup.sh                 # writes backups/portfolio-db-YYYY-MM-DD-HHMMSS.sql
#   ./scripts/backup.sh path/out.sql    # custom output path
#
# Notes:
# - Export includes media_blobs, so the file can be large (images are base64 TEXT).
# - Restore with: npx wrangler d1 execute portfolio-db --remote --file=<file>
# - D1 Time Travel on the free plan covers the last 7 days as a quick undo.
set -euo pipefail

DB_NAME="${D1_DATABASE_NAME:-portfolio-db}"
STAMP="$(date +%Y-%m-%d-%H%M%S)"
OUT="${1:-backups/${DB_NAME}-${STAMP}.sql}"

mkdir -p "$(dirname "$OUT")"
echo "Exporting ${DB_NAME} to ${OUT} ..."
npx wrangler d1 export "$DB_NAME" --remote --output "$OUT"
echo "Done: ${OUT}"
