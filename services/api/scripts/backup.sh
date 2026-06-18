#!/usr/bin/env bash
# Create a timestamped pg_dump of the routepulse database via the running Docker
# container.  Writes a gzipped SQL file to BACKUP_DIR (default: ./backups/).
#
# Usage (from repo root):
#   ./services/api/scripts/backup.sh [output_dir]
#
# Prerequisites: Docker Compose stack must be running (pnpm infra:up).

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
BACKUP_DIR="${1:-$REPO_ROOT/backups}"
mkdir -p "$BACKUP_DIR"

TIMESTAMP=$(date +%Y%m%dT%H%M%S)
OUT="$BACKUP_DIR/routepulse-$TIMESTAMP.sql.gz"

echo "→ Dumping database to $OUT ..."
docker compose -f "$REPO_ROOT/infra/docker-compose.yml" exec -T postgres \
  pg_dump \
    -U "${POSTGRES_USER:-routepulse}" \
    "${POSTGRES_DB:-routepulse}" \
  | gzip >"$OUT"

echo "✓ Backup complete: $OUT ($(du -h "$OUT" | cut -f1))"
