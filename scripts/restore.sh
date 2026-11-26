#!/usr/bin/env bash
# Restore database dari file dump hasil scripts/backup.sh.
# SEMUA data di database saat ini akan diganti.
# Pemakaian: scripts/restore.sh backups/20261028-120000/n8n.dump
set -euo pipefail

dump="${1:?Pemakaian: $0 <path/ke/n8n.dump>}"
[ -f "$dump" ] || { echo "File tidak ditemukan: $dump" >&2; exit 1; }
dump="$(cd "$(dirname "$dump")" && pwd)/$(basename "$dump")"

cd "$(dirname "$0")/.."
set -a; . ./.env; set +a

read -r -p "Database '$POSTGRES_DB' akan DITIMPA. Ketik 'yes' untuk lanjut: " answer
[ "$answer" = "yes" ] || { echo "Dibatalkan."; exit 1; }

echo "[1/4] Menghentikan semua service..."
docker compose stop

echo "[2/4] Menyalakan postgres saja..."
docker compose up -d --wait postgres

echo "[3/4] Restore database..."
docker compose cp "$dump" postgres:/tmp/n8n.dump
docker compose exec -T postgres pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  --clean --if-exists --no-owner --role="$POSTGRES_NON_ROOT_USER" /tmp/n8n.dump
docker compose exec -T postgres rm -f /tmp/n8n.dump

echo "[4/4] Menyalakan kembali stack..."
docker compose up -d

echo "Restore selesai."
