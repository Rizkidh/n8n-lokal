#!/bin/bash
# Dijalankan sekali saat volume postgres pertama kali dibuat.
# Membuat user non-root untuk n8n (least privilege) sebagai owner database.
set -euo pipefail

if [ -z "${POSTGRES_NON_ROOT_USER:-}" ] || [ -z "${POSTGRES_NON_ROOT_PASSWORD:-}" ]; then
  echo "init-data: POSTGRES_NON_ROOT_USER/PASSWORD tidak di-set, lewati." >&2
  exit 0
fi

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<EOSQL
CREATE USER "${POSTGRES_NON_ROOT_USER}" WITH PASSWORD '${POSTGRES_NON_ROOT_PASSWORD}';
ALTER DATABASE "${POSTGRES_DB}" OWNER TO "${POSTGRES_NON_ROOT_USER}";
ALTER SCHEMA public OWNER TO "${POSTGRES_NON_ROOT_USER}";
GRANT ALL PRIVILEGES ON DATABASE "${POSTGRES_DB}" TO "${POSTGRES_NON_ROOT_USER}";
EOSQL

echo "init-data: user '${POSTGRES_NON_ROOT_USER}' dibuat."
