#!/usr/bin/env bash
# Deploy SMB mount untuk n8n di Kubernetes.
# Tujuan: sekali command apply secret + PV/PVC + patch deployment.
set -euo pipefail

cd "$(dirname "$0")/.."

NAMESPACE="n8n"
DEPLOY_MAIN="n8n"
DEPLOY_WORKER="n8n-worker"
SMB_DIR="k8s/smb"
SECRET_EXAMPLE="$SMB_DIR/01-secret-smb-credentials.example.yaml"
SECRET_FILE="$SMB_DIR/01-secret-smb-credentials.yaml"
PV_PVC_FILE="$SMB_DIR/02-pv-pvc-smb-report-bmc.example.yaml"
PATCH_FILE="$SMB_DIR/03-patch-deployments-volume.example.yaml"
VERIFY_PATH="/files/report-bmc/Automation/BMC Report"
FROM_ENV=0
SECRET_NAME="smb-credentials"
SMB_USERNAME="${SMB_USERNAME:-}"
SMB_PASSWORD="${SMB_PASSWORD:-}"
SMB_ENV_FILE=""

usage() {
  cat <<'EOF'
Pemakaian:
  scripts/deploy-smb-k8s.sh [opsi]

Opsi:
  --namespace <name>       Namespace target (default: n8n)
  --deploy-main <name>     Deployment main n8n (default: n8n)
  --deploy-worker <name>   Deployment worker n8n (default: n8n-worker)
  --verify-path <path>     Path dalam pod untuk verifikasi ls
  --from-env               Buat/update secret dari env (SMB_USERNAME, SMB_PASSWORD)
  --env-file <path>        Load env file sebelum baca SMB_USERNAME/SMB_PASSWORD
  -h, --help               Tampilkan bantuan

Alur mode default (file secret):
  1) Jika file k8s/smb/01-secret-smb-credentials.yaml belum ada,
     script akan membuat dari file example lalu berhenti.
  2) Isi username/password SMB di file secret.
  3) Jalankan script lagi untuk apply semua manifest.

Alur mode env (--from-env):
  1) Export SMB_USERNAME dan SMB_PASSWORD (atau pakai --env-file).
  2) Script akan create/apply secret smb-credentials otomatis.
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --namespace)
      NAMESPACE="${2:-}"
      shift 2
      ;;
    --deploy-main)
      DEPLOY_MAIN="${2:-}"
      shift 2
      ;;
    --deploy-worker)
      DEPLOY_WORKER="${2:-}"
      shift 2
      ;;
    --verify-path)
      VERIFY_PATH="${2:-}"
      shift 2
      ;;
    --from-env)
      FROM_ENV=1
      shift
      ;;
    --env-file)
      SMB_ENV_FILE="${2:-}"
      shift 2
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

command -v kubectl >/dev/null || { echo "kubectl tidak ditemukan di PATH." >&2; exit 1; }

[ -f "$PV_PVC_FILE" ] || { echo "File tidak ditemukan: $PV_PVC_FILE" >&2; exit 1; }
[ -f "$PATCH_FILE" ] || { echo "File tidak ditemukan: $PATCH_FILE" >&2; exit 1; }

if [ "$FROM_ENV" -eq 1 ] && [ -z "$SMB_ENV_FILE" ] && [ -f ".env" ]; then
  SMB_ENV_FILE=".env"
fi

if [ -n "$SMB_ENV_FILE" ]; then
  [ -f "$SMB_ENV_FILE" ] || { echo "Env file tidak ditemukan: $SMB_ENV_FILE" >&2; exit 1; }
  # shellcheck disable=SC1090
  set -a
  source "$SMB_ENV_FILE"
  set +a
  SMB_USERNAME="${SMB_USERNAME:-}"
  SMB_PASSWORD="${SMB_PASSWORD:-}"
fi

if [ "$FROM_ENV" -eq 1 ]; then
  [ -n "$SMB_USERNAME" ] || { echo "SMB_USERNAME kosong. Isi env dulu." >&2; exit 1; }
  [ -n "$SMB_PASSWORD" ] || { echo "SMB_PASSWORD kosong. Isi env dulu." >&2; exit 1; }

  echo "[1/6] Apply secret SMB dari env"
  kubectl -n "$NAMESPACE" create secret generic "$SECRET_NAME" \
    --from-literal=username="$SMB_USERNAME" \
    --from-literal=password="$SMB_PASSWORD" \
    --dry-run=client -o yaml | kubectl apply -f -
else
  [ -f "$SECRET_EXAMPLE" ] || { echo "File tidak ditemukan: $SECRET_EXAMPLE" >&2; exit 1; }

  if [ ! -f "$SECRET_FILE" ]; then
    cp "$SECRET_EXAMPLE" "$SECRET_FILE"
    echo "Template secret dibuat: $SECRET_FILE"
    echo "Isi credential SMB lalu jalankan ulang script ini."
    exit 1
  fi

  if grep -q 'NAS_USERNAME\|NAS_PASSWORD' "$SECRET_FILE"; then
    echo "Credential SMB belum diisi di: $SECRET_FILE" >&2
    echo "Ganti NAS_USERNAME dan NAS_PASSWORD dulu, lalu jalankan ulang." >&2
    exit 1
  fi

  echo "[1/6] Apply secret SMB dari file"
  kubectl apply -f "$SECRET_FILE"
fi

echo "[2/6] Apply PV/PVC SMB"
kubectl apply -f "$PV_PVC_FILE"

echo "[3/6] Apply patch deployment volume"
kubectl apply -f "$PATCH_FILE"

echo "[4/6] Tunggu rollout deployment main: $DEPLOY_MAIN"
kubectl -n "$NAMESPACE" rollout status "deploy/$DEPLOY_MAIN"

echo "[5/6] Tunggu rollout deployment worker: $DEPLOY_WORKER"
kubectl -n "$NAMESPACE" rollout status "deploy/$DEPLOY_WORKER"

echo "[6/6] Verifikasi mount di pod"
kubectl -n "$NAMESPACE" exec "deploy/$DEPLOY_MAIN" -- ls -lah "$VERIFY_PATH"
kubectl -n "$NAMESPACE" exec "deploy/$DEPLOY_WORKER" -- ls -lah "$VERIFY_PATH"

echo
echo "Selesai. Path file di n8n:"
echo "  /files/report-bmc/Automation/BMC Report/Incident Report.xlsx"
echo "Catatan: pastikan ekstensi file .xlsx (bukan .xlxs)."
