#!/usr/bin/env bash
# Backup database PostgreSQL + export workflow & credential (terenkripsi) ke backups/<timestamp>.
set -euo pipefail

cd "$(dirname "$0")/.."
set -a; . ./.env; set +a

dest="backups/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$dest"

echo "[1/3] Dump database..."
docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f /tmp/n8n.dump
docker compose cp postgres:/tmp/n8n.dump "$dest/n8n.dump"
docker compose exec -T postgres rm -f /tmp/n8n.dump

echo "[2/3] Export workflow & credential..."
docker compose exec -T n8n sh -c "rm -rf /tmp/export && n8n export:workflow --backup --output=/tmp/export/workflows/ && (n8n export:credentials --backup --output=/tmp/export/credentials/ || echo 'Tidak ada credential untuk diekspor')"
docker compose cp n8n:/tmp/export/. "$dest"
docker compose exec -T n8n rm -rf /tmp/export

echo "[3/3] Selesai: $dest"
echo "Credential tetap terenkripsi; restore butuh N8N_ENCRYPTION_KEY yang sama."
