#!/usr/bin/env bash
# Import semua file *.workflow.json dari repo ke service n8n.
# Default: import tanpa publish. Tambahkan --publish untuk publish workflow setelah import.
set -euo pipefail

cd "$(dirname "$0")/.."

SERVICE="n8n"
WORKFLOW_DIR="workflows"
PUBLISH=0
DRY_RUN=0

usage() {
  cat <<'EOF'
Pemakaian:
  scripts/import-workflows.sh [opsi]

Opsi:
  --dir <path>      Folder sumber workflow (default: workflows)
  --service <name>  Nama service docker compose n8n (default: n8n)
  --publish         Publish workflow setelah import (butuh field id di JSON)
  --dry-run         Tampilkan file yang akan diimport, tanpa ubah server
  -h, --help        Tampilkan bantuan

Contoh:
  ./scripts/import-workflows.sh
  ./scripts/import-workflows.sh --publish
  ./scripts/import-workflows.sh --dir workflows --service n8n
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --dir)
      WORKFLOW_DIR="${2:-}"
      shift 2
      ;;
    --service)
      SERVICE="${2:-}"
      shift 2
      ;;
    --publish)
      PUBLISH=1
      shift
      ;;
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Argumen tidak dikenal: $1" >&2
      usage
      exit 1
      ;;
  esac
done

if [ ! -d "$WORKFLOW_DIR" ]; then
  echo "Folder tidak ditemukan: $WORKFLOW_DIR" >&2
  exit 1
fi

files=()
while IFS= read -r f; do
  files+=("$f")
done < <(find "$WORKFLOW_DIR" -type f -name '*.workflow.json' | sort)

if [ "${#files[@]}" -eq 0 ]; then
  echo "Tidak ada file *.workflow.json di $WORKFLOW_DIR"
  exit 1
fi

echo "Ditemukan ${#files[@]} workflow JSON."

if [ "$DRY_RUN" -eq 1 ]; then
  echo "Mode dry-run. Tidak ada perubahan di server."
  for f in "${files[@]}"; do
    echo "- $f"
  done
  exit 0
fi

echo "[1/3] Cek service '$SERVICE'..."
docker compose exec -T "$SERVICE" n8n --version >/dev/null

tmp_dir="/tmp/repo-workflows-import"
cleanup() {
  docker compose exec -T "$SERVICE" sh -lc "rm -rf '$tmp_dir'" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "[2/3] Import workflow..."
docker compose exec -T "$SERVICE" sh -lc "rm -rf '$tmp_dir' && mkdir -p '$tmp_dir'"

i=0
total="${#files[@]}"
for file in "${files[@]}"; do
  i=$((i + 1))
  base="$(basename "$file")"
  target="$tmp_dir/$i-$base"

  echo "[$i/$total] Import: $file"
  docker compose cp "$file" "$SERVICE:$target" >/dev/null
  docker compose exec -T "$SERVICE" n8n import:workflow --input="$target" >/dev/null

  # Error workflow wajib published agar bisa dipanggil; workflow tanpa trigger selain manual tidak bisa di-publish
  is_error_wf=0
  grep -q '"n8n-nodes-base.errorTrigger"' "$file" && is_error_wf=1
  if [ "$PUBLISH" -eq 1 ] || [ "$is_error_wf" -eq 1 ]; then
    wf_id="$(sed -nE 's/^[[:space:]]*"id"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/p' "$file" | head -n1)"
    if [ -z "$wf_id" ]; then
      echo "      lewati publish: field id tidak ditemukan"
    elif ! grep -E '"type": *"[^"]*Trigger"' "$file" | grep -qv manualTrigger; then
      echo "      lewati publish: hanya punya trigger manual"
    else
      docker compose exec -T "$SERVICE" n8n publish:workflow --id="$wf_id" >/dev/null
      echo "      publish: $wf_id"
    fi
  fi
done

echo "[3/3] Selesai."
echo "Tips: restart worker agar pakai versi terbaru -> docker compose restart n8n-worker"
