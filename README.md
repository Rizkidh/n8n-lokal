# n8n — Local Enterprise Stack (Docker)

Stack n8n self-hosted untuk development lokal dengan arsitektur yang sama seperti production enterprise: **queue mode**, PostgreSQL, Redis, worker terpisah, task runner terisolasi, dan reverse proxy HTTPS opsional.

## Arsitektur

```
                 ┌──────────── network: app ────────────┐
 Browser ──► [caddy :443]* ──► [n8n main :5678] ──┐     │
 (127.0.0.1)                   editor/API/webhook │     │
                                                  │     │
                               [n8n-worker] ◄─────┼──── [n8n-runner]
                                execute jobs      │      Code node JS/Python
                 └────────────────────────────────┼─────┘
                 ┌──────── network: backend (internal, tanpa internet) ──┐
                 │        [postgres]            [redis]                  │
                 │        data & credential     antrian job              │
                 └───────────────────────────────────────────────────────┘
 * opsional (profile "proxy")
```

| Service      | Image              | Fungsi                                                         |
|--------------|--------------------|----------------------------------------------------------------|
| `n8n`        | `n8nio/n8n`        | Editor UI, REST API, menerima webhook & trigger, migrasi DB    |
| `n8n-worker` | `n8nio/n8n`        | Mengeksekusi workflow dari antrian Redis                       |
| `n8n-runner` | `n8n-runners-kustom` | Sidecar worker; menjalankan Code node di proses terisolasi. Di-build dari `n8nio/runners` + library tambahan (lihat [Library tambahan untuk Code node](#library-tambahan-untuk-code-node)) |
| `postgres`   | `postgres:17`      | Database (user aplikasi non-superuser)                         |
| `redis`      | `redis:7.4`        | Antrian (BullMQ), AOF persistence, `noeviction`                |
| `caddy`      | `caddy:2`          | Reverse proxy HTTPS + security headers (opsional)              |

## Best practice yang diterapkan

- **Versi image di-pin** (`N8N_VERSION`), n8n dan runners selalu versi yang sama.
- **Secret tidak di-hardcode**: semua dari `.env` (di-`.gitignore`), dibuat otomatis dengan secret acak 256-bit. Compose gagal start jika secret wajib kosong (`${VAR:?}`).
- **Least privilege**: n8n memakai user Postgres non-superuser; container jalan dengan `no-new-privileges` dan `cap_drop: ALL`.
- **Segmentasi jaringan**: Postgres & Redis di network `internal` (tidak punya akses internet, tidak di-expose ke host).
- **Port hanya di-bind ke `127.0.0.1`**, tidak terbuka ke jaringan kantor/LAN.
- **Queue mode + offload manual execution ke worker**: main tetap responsif, worker bisa di-scale.
- **Task runner external**: kode user di Code node tidak jalan di proses n8n.
- **Healthcheck & startup ordering**: worker menunggu main selesai migrasi DB.
- **Resource limit** CPU/memori per container, **log rotation** (10 MB × 5).
- **Audit trail**: log n8n ke file (`logs/`), semua eksekusi disimpan 90 hari, log audit JSONL per laporan dan per error (lihat [Audit & logging](#audit--logging)).
- **Error Workflow** terpusat (`Penanganan Error (Audit)`) untuk semua workflow, retry otomatis pada node yang mengakses NAS.
- **Telemetri dimatikan**, Public API, community package dan template online dimatikan, akses env var dari node diblokir, akses file dibatasi ke `/files`.
- **Backup/restore** terskrip (DB dump + export workflow & credential terenkripsi).
- **Workflow sebagai kode** di `workflows/` dengan tes otomatis (`cd workflows && npm ci && npm run verify`).

## Prasyarat

- Docker Desktop (Windows: backend WSL 2) atau Docker Engine + Compose v2.20+
- Minimal 4 GB RAM dialokasikan untuk Docker

## Quick start

**Windows (PowerShell):**

```powershell
powershell -ExecutionPolicy Bypass -File scripts\init.ps1   # buat .env + secret
docker compose up -d
docker compose ps
```

**Linux / macOS:**

```bash
chmod +x scripts/*.sh
./scripts/init.sh
docker compose up -d
```

Buka <http://localhost:5678> lalu buat akun owner.

> **Simpan `N8N_ENCRYPTION_KEY` dari `.env` ke password manager / vault perusahaan.** Tanpa key ini, credential yang tersimpan tidak bisa didekripsi.

## Operasional sehari-hari

```bash
docker compose ps                      # status & health
docker compose logs -f n8n n8n-worker  # log
docker compose restart n8n-worker      # restart service tertentu
docker compose down                    # stop (data tetap aman di volume)
docker compose down -v                 # HAPUS SEMUA DATA (hati-hati!)
```

Metrics Prometheus tersedia di <http://localhost:5678/metrics>.

## Audit & logging

| Jejak | Lokasi | Isi |
|---|---|---|
| Log aplikasi n8n | `logs/n8n-main.log`, `logs/n8n-worker.log` (rotasi 50 MB × 30) | Start/stop, migrasi, eksekusi, error |
| Riwayat eksekusi | Database n8n (menu *Executions*), 90 hari | Input/output setiap node, sukses maupun gagal |
| Audit laporan | `local-files/audit/laporan-ti.jsonl` | Per laporan: waktu, ID eksekusi, pemicu, periode, file input (ukuran + SHA-256 + sheet yang tidak dibaca), jumlah baris, file output (SHA-256) |
| Audit error | `local-files/audit/error.jsonl` | Per eksekusi gagal: workflow, ID eksekusi, node terakhir, pesan error |
| Log PostgreSQL | `docker compose logs postgres` | Koneksi, diskoneksi, perubahan skema (DDL) |
| Log container | `docker compose logs <service>` (rotasi 10 MB × 5) | stdout semua service |

Setiap baris file `.jsonl` adalah satu objek JSON. Hash SHA-256 dipakai untuk membuktikan file input/output yang dipakai sebuah laporan tidak berubah sesudahnya. Salin folder `logs/` dan `local-files/audit/` ke penyimpanan arsip/SIEM sesuai kebijakan retensi.

Pemeriksaan keamanan bawaan n8n: `docker compose exec n8n n8n audit`.

## Mode HTTPS (Caddy)

1. Di `.env`, ganti blok "Akses & URL" dengan blok HTTPS yang ada di komentar (`N8N_HOST=n8n.localhost`, dst.).
2. Jalankan: `docker compose --profile proxy up -d`
3. Buka <https://n8n.localhost>. Sertifikat dari CA internal Caddy; agar browser percaya, import root CA:
   ```bash
   docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt ./caddy-root.crt
   ```
   lalu install `caddy-root.crt` ke *Trusted Root Certification Authorities*.

## Scaling worker

Setiap worker butuh satu sidecar runner. Tambahkan di `docker-compose.yml` di bawah `services:`:

```yaml
  n8n-worker-2:
    <<: *base
    image: n8nio/n8n:${N8N_VERSION}
    command: ["worker", "--concurrency=${N8N_WORKER_CONCURRENCY:-10}"]
    environment:
      <<: *n8n-worker-env
    volumes: [./local-files:/files]
    networks: [backend, app]
    cap_drop: [ALL]
    depends_on: { n8n: { condition: service_healthy } }
    healthcheck: *n8n-healthcheck

  n8n-runner-2:
    <<: *base
    image: n8n-runners-kustom:${N8N_VERSION}   # image yang sama dengan n8n-runner
    environment:
      N8N_RUNNERS_TASK_BROKER_URI: http://n8n-worker-2:5679
      N8N_RUNNERS_AUTH_TOKEN: ${N8N_RUNNERS_AUTH_TOKEN}
      N8N_RUNNERS_AUTO_SHUTDOWN_TIMEOUT: 15
    networks: [app]
    cap_drop: [ALL]
    depends_on: { n8n-worker-2: { condition: service_healthy } }
```

## Library tambahan untuk Code node

Image runner di-build dari [config/runners/Dockerfile](config/runners/Dockerfile): `n8nio/runners` ditambah library npm yang bisa di-`require()` dari Code node JavaScript.

| Library | Dipakai untuk |
|---|---|
| `pptxgenjs` | Membuat laporan PowerPoint (workflow "Top 3 Masalah WO -> PowerPoint") |
| `docx` | Membuat laporan Word (workflow "Laporan Kinerja ITSM -> Word") |
| `@resvg/resvg-js` | Mengubah diagram SVG menjadi PNG untuk laporan Word, memakai font Liberation Sans yang ikut dipasang di image |

Library dipasang di `/opt/runners/node_modules`, bukan di folder `task-runner-javascript`. Menjalankan `pnpm add` di folder runner menghapus paket bawaan runner sehingga runner gagal start (`Cannot find module '@n8n/di'`).

Menambah library: tambahkan di `pnpm add` dan di `IZINKAN` pada Dockerfile, lalu:

```bash
docker compose build n8n-runner && docker compose up -d n8n-runner
```

## Backup & restore

```powershell
# Windows
powershell -ExecutionPolicy Bypass -File scripts\backup.ps1
powershell -ExecutionPolicy Bypass -File scripts\restore.ps1 -DumpFile backups\<timestamp>\n8n.dump
```

```bash
# Linux / macOS
./scripts/backup.sh
./scripts/restore.sh backups/<timestamp>/n8n.dump
```

Hasil backup di `backups/<timestamp>/`:
- `n8n.dump` — full dump PostgreSQL (format custom `pg_restore`)
- `workflows/` — satu file JSON per workflow (cocok untuk version control / review)
- `credentials/` — credential **terenkripsi** dengan `N8N_ENCRYPTION_KEY`

## Import workflow dari repo (auto)

Gunakan saat deploy server baru / sinkronisasi dari folder `workflows/` ke database n8n.

```powershell
# Windows
powershell -ExecutionPolicy Bypass -File scripts\import-workflows.ps1
powershell -ExecutionPolicy Bypass -File scripts\import-workflows.ps1 -Publish
```

```bash
# Linux / macOS
./scripts/import-workflows.sh
./scripts/import-workflows.sh --publish
```

Keterangan:
- Default script hanya import (belum publish).
- Opsi publish memanggil `n8n publish:workflow --id=<id>` untuk tiap file.
- Aman untuk workflow yang punya `id` tetap: import ulang akan menimpa workflow lama, bukan duplikat.

## Upgrade n8n

1. Jalankan backup.
2. Baca [release notes](https://docs.n8n.io/release-notes/) untuk breaking changes.
3. Ubah `N8N_VERSION` di `.env` (berlaku untuk `n8n` dan `runners`).
4. `docker compose pull --ignore-buildable && docker compose up -d --build` (image runner kustom di-build ulang dari versi baru)
5. Cek `docker compose logs -f n8n` sampai migrasi selesai dan status `healthy`.

Untuk lingkungan corporate, uji upgrade di environment ini dulu sebelum promosi ke staging/production.

**Upgrade versi mayor PostgreSQL** (mis. 16 → 17) tidak bisa memakai volume data lama. Langkahnya: backup, ubah `POSTGRES_VERSION`, ganti nama volume data di `docker-compose.yml` (volume lama tetap disimpan untuk rollback), `docker compose up -d --wait postgres`, restore dump dengan `pg_restore --no-owner --role=<POSTGRES_NON_ROOT_USER>`, lalu `docker compose up -d`. Hapus volume lama (`docker volume rm n8n_postgres_data`) setelah semuanya terverifikasi.

## Struktur project

```
.
├── docker-compose.yml        # definisi stack
├── .env.example              # template konfigurasi (di-commit)
├── .env                      # konfigurasi + secret (TIDAK di-commit)
├── config/
│   ├── caddy/Caddyfile       # reverse proxy & security headers
│   ├── postgres/init-data.sh # buat user DB non-root saat init pertama
│   └── runners/Dockerfile    # image runner + library tambahan untuk Code node
├── scripts/                  # init, backup, restore (.ps1 & .sh)
├── workflows/                # workflow sebagai kode + tes (lihat workflows/laporan-performance-ti/README.md)
├── local-files/              # di-mount ke /files (satu-satunya folder yang bisa diakses node file)
│   └── audit/                # log audit JSONL (TIDAK di-commit)
├── logs/                     # log aplikasi n8n (TIDAK di-commit)
└── backups/                  # output backup (TIDAK di-commit)
```

## Menuju production

Stack ini sudah mengikuti pola production. Saat deploy ke server/korporat, tambahkan:

- **Secret management**: pindahkan secret dari `.env` ke Vault / AWS Secrets Manager / Azure Key Vault (n8n mendukung suffix `_FILE`, mis. `DB_POSTGRESDB_PASSWORD_FILE`).
- **Database & Redis terkelola** (RDS/Cloud SQL, ElastiCache/Memorystore) dengan backup otomatis & HA.
- **TLS publik**: hapus `tls internal` di Caddyfile dan pakai domain asli, atau gunakan ingress/load balancer perusahaan.
- **Webhook processor terpisah** (`command: webhook`) dan beberapa instance main (multi-main) bila butuh HA.
- **Fitur lisensi Enterprise n8n**: SSO (SAML/OIDC), LDAP, RBAC/projects, log streaming, external secrets, source control (Git), dan S3 binary data.
- **Monitoring**: scrape `/metrics` dengan Prometheus, kirim log container ke SIEM/ELK.
- **Image scanning** (Trivy/Grype) dan pin image berdasarkan digest (`image@sha256:...`).

## Troubleshooting

| Gejala | Solusi |
|---|---|
| `POSTGRES_... belum di-set` saat `up` | `.env` belum dibuat → jalankan `scripts/init`. |
| Login loop / cookie error di http | Pastikan `N8N_SECURE_COOKIE=false` untuk mode http lokal. |
| Postgres error `role "n8n" does not exist` | Volume dibuat sebelum `.env` lengkap. `docker compose down -v` lalu `up -d` (data hilang). |
| `init-data.sh: bad interpreter` | File ber-line-ending CRLF. Ubah ke LF (sudah diatur via `.gitattributes`). |
| Permission denied di `/files` (Linux) | `sudo chown -R 1000:1000 local-files` |
| Code node timeout / tidak jalan | Cek `docker compose logs n8n-runner`; token runner harus sama dengan worker. |
| Code node: `Cannot find module` / `not allowed` | Library belum ada di image runner atau belum masuk `IZINKAN` di `config/runners/Dockerfile`; build ulang runner. |
