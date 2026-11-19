#!/usr/bin/env bash
# Membuat file .env dari .env.example dan mengisi setiap CHANGE_ME dengan secret acak.
set -euo pipefail

cd "$(dirname "$0")/.."

if [ -f .env ]; then
  echo ".env sudah ada, tidak ditimpa. Hapus manual jika ingin generate ulang."
  exit 0
fi

command -v openssl >/dev/null || { echo "openssl dibutuhkan." >&2; exit 1; }

awk '{
  while (index($0, "CHANGE_ME")) {
    cmd = "openssl rand -hex 32"; cmd | getline s; close(cmd)
    sub(/CHANGE_ME/, s)
  }
  print
}' .env.example > .env
chmod 600 .env

mkdir -p local-files backups

echo ".env berhasil dibuat dengan secret acak."
echo "PENTING: backup nilai N8N_ENCRYPTION_KEY ke password manager/vault."
