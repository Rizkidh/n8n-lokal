# SMB NAS untuk n8n di Kubernetes

Tujuan: n8n baca file NAS SMB `\\172.16.9.70\report-bmc\Automation\BMC Report\Incident Report.xlsx` dari path lokal pod.

## Prasyarat

1. Cluster sudah pasang SMB CSI Driver (`smb.csi.k8s.io`).
2. Namespace n8n ada (`n8n`).
3. Deployment `n8n` dan `n8n-worker` ada.
4. Di n8n env masih pakai:

```env
N8N_RESTRICT_FILE_ACCESS_TO=/files
```

## File manifest

- `01-secret-smb-credentials.example.yaml`  
  Secret username/password NAS.
- `02-pv-pvc-smb-report-bmc.example.yaml`  
  PV/PVC SMB ke `//172.16.9.70/report-bmc`.
- `03-patch-deployments-volume.example.yaml`  
  Patch mount PVC ke pod `n8n` + `n8n-worker` pada `/files/report-bmc`.

## Langkah pakai (1 command)

Pakai script helper:

```bash
./scripts/deploy-smb-k8s.sh
```

Atau pakai env (tanpa file secret):

```bash
export SMB_USERNAME='user_smb'
export SMB_PASSWORD='password_smb'
./scripts/deploy-smb-k8s.sh --from-env
```

Kalau sudah punya `.env` di root repo, isi variabel ini di sana:

```env
SMB_USERNAME=user_smb
SMB_PASSWORD=password_smb
```

Lalu cukup jalankan:

```bash
./scripts/deploy-smb-k8s.sh --from-env
```

Script otomatis load `.env` kalau `--from-env` dipakai.

Run pertama akan membuat template secret:

```text
k8s/smb/01-secret-smb-credentials.yaml
```

Isi dulu `username` dan `password`, lalu jalankan lagi:

```bash
./scripts/deploy-smb-k8s.sh
```

Script akan otomatis:

1. apply Secret SMB,
2. apply PV/PVC,
3. apply patch Deployment (`n8n` + `n8n-worker`),
4. tunggu rollout,
5. verifikasi mount lewat `ls` di dua deployment.

Opsional kalau nama namespace/deployment beda:

```bash
./scripts/deploy-smb-k8s.sh \
  --namespace n8n \
  --deploy-main n8n \
  --deploy-worker n8n-worker
```

Kalau env ada di file terpisah:

```bash
./scripts/deploy-smb-k8s.sh --from-env --env-file /path/ke/smb.env
```

Contoh isi `smb.env`:

```env
SMB_USERNAME=user_smb
SMB_PASSWORD=password_smb
```

## Path di n8n workflow:

```text
/files/report-bmc/Automation/BMC Report/Incident Report.xlsx
```

## Catatan penting

- Pastikan nama file benar: `Incident Report.xlsx` (bukan `.xlxs`).
- Jika Deployment/container name beda, edit file patch nomor 3.
- Kalau SMB server butuh versi lain, ubah `mountOptions` (misal `vers=2.1`).
- Untuk hindari file setengah jadi saat update, upstream proses writer sebaiknya pakai pola temp + rename.
