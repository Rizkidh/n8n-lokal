# Workflow: Laporan Performance Layanan TI (Excel BMC → Word)

Membaca export BMC Remedy (.xlsx) lalu menghasilkan laporan Word dengan susunan
"Laporan Performance Layanan TI" (cover, kata pengantar, daftar isi, Bab 1–5).

## Cara pakai

**Jalankan manual** — workflow membaca file langsung dari SMB mount path
`/files/report-bmc/Automation/**/*.xlsx`. Jalankan _Execute workflow_ pada node **Jalankan Manual**.
Hasil Word disimpan di `local-files/laporan-ti/output/`.

**Otomatis setiap bulan** — node **Jadwal Bulanan** berjalan tanggal 1 pukul 06:00 WIB
(workflow harus aktif/published). Node ini membaca semua .xlsx di
`/files/report-bmc/Automation/**/*.xlsx` dan membuat laporan untuk **bulan sebelumnya**
(dijalankan 1 Desember → laporan November).
Excel di folder SMB boleh terus bertambah (kumulatif), atau setiap bulan ditambah file baru.
Tiket ganda dihitung sekali, dan yang dipakai hanya Januari s.d. bulan laporan ditambah 2 bulan
sebelumnya untuk tabel 3 bulan. Jika bulan laporan tidak punya tiket (export belum diperbarui),
eksekusi gagal dengan pesan yang jelas dan tidak menghasilkan laporan kosong. Hasil disimpan
sebagai `Laporan_Performance_Layanan_TI_<Bulan>_<Tahun>.docx` di folder output, satu file per bulan.

Periode laporan dari form/manual = bulan terbaru pada data, atau isi kolom _Periode (YYYY-MM)_ di form.
Setelah Word dibuka, tekan **Yes** saat diminta memperbarui field agar Daftar Isi terisi.

## Format input yang dikenali

Node **Baca Excel dari SMB Automation** membaca file berikut dari `/files/report-bmc/Automation/`.
Jenis setiap sheet dikenali dari header-nya (boleh ada baris judul di atas header). Sheet lain
(misalnya pivot buatan tangan) tidak dibaca dan namanya dicatat di log serta di audit.

| File                                       | Header yang dikenali                                                                  | Dipakai untuk              |
| ------------------------------------------ | ------------------------------------------------------------------------------------- | -------------------------- |
| `SLA_Incident.xlsx`, `SLA_Work_Order.xlsx` | `MeasurementStatus` + `No. Incident` / `Work Order ID`                                | SLA (2.1, 2.4, 2.6, Bab 1) |
| `OLA_Incident.xlsx`, `OLA_Work_Order.xlsx` | `MeasurementStatus`, `Group Tier`, `GoalCategoryChar`, `OLA Group`, `Duplicate Check` | OLA (2.2, 2.5)             |
| `Problem_Management.xlsx`                  | `Problem`, `Akar Masalah` (sheet `Problem_<Bulan>_<Tahun>`)                           | Problem (2.7)              |
| `Survey_Request.xlsx`                      | `Request ID`, `Survey Value`                                                          | Survey (2.8)               |

Folder `Automation` sebaiknya hanya berisi export asli BMC. Buat pivot atau olahan manual di salinan
file lain, agar hash SHA-256 di log audit membuktikan data sumber tidak diubah.

## Cara angka dihitung

Rumus lengkap per poin ada di [SPESIFIKASI.md](SPESIFIKASI.md) (dokumen internal; rumus tidak dicetak di laporan Word). Ringkasnya:

- **SLA** = Met ÷ (Met + Missed) dari `MeasurementStatus`, dedup per tiket (Met terakhir; jika tidak
  ada Met, Missed terakhir). `Detached`/kosong tidak masuk %, tetapi masuk jumlah tiket.
- **OLA** = Met ÷ (Met + Missed) setelah filter bulan, `Group Tier`, `GoalCategoryChar` (Response /
  Resolution) dan `OLA Group`, lalu dedup per `Duplicate Check` (ada Met dan Missed → Missed dihapus).
- **Problem** = jumlah per `Status`; area dan kategori RCA = jumlah per `Aplikasi` (baris dengan no. PBI).
- **Survey** = % Memuaskan = (nilai 4 + 5) ÷ total, keseluruhan dan per `Type` / `Category 1`.
- **Event SOC** dipisahkan dari statistik incident.

## Bab tanpa data

`sembunyikanTanpaData` di blok `CONFIG` (`src/baca-excel.js`) mengatur bagian yang belum punya data:
`false` (saat ini) = tetap dibuat dengan isian kosong; `true` = tidak dibuat, dan daftar bagian
yang dilewati ada di output node **Rakit Word** (field `dilewati`). Bab yang dibuat diatur di
`BAB_AKTIF` pada `build.js` (saat ini Bab 1 dan 2).

## Audit dan error

- **Catat Audit** → **Tulis Log Audit** menambah satu baris JSON ke `local-files/audit/laporan-ti.jsonl`
  untuk setiap laporan: waktu, ID eksekusi, pemicu, periode, file input (ukuran, SHA-256, sheet yang
  tidak dibaca), jumlah baris per data, dan file output (ukuran, SHA-256).
- Jika eksekusi gagal, workflow **Penanganan Error (Audit)** (`workflows/penanganan-error/`) mencatat
  satu baris ke `local-files/audit/error.jsonl`.
- Node yang mengakses NAS memakai retry 3 kali (jeda 5 detik); batas waktu eksekusi 30 menit.

## Struktur node dan file

```
[Jalankan Manual] ─┬→ [Baca Excel dari SMB Automation] ─┬→ [Baca OLA BMC] ─┐
[Jadwal Bulanan]  ─┘                                     └→ [Baca SLA BMC] ─┴→ [Sinkron OLA SLA] → [Gabung SLA OLA]
                                                                                                    ↓
[Bab 1] → [Bab 2] → [Rakit Word] → [Simpan ke Folder Output] → [Catat Audit] → [Tulis Log Audit]
```

| Node n8n                                  | File sumber                           | Isi                                                   |
| ----------------------------------------- | ------------------------------------- | ----------------------------------------------------- |
| Baca OLA BMC / Baca SLA BMC               | `src/baca-excel.js`                   | Baca .xlsx (file OLA / file SLA), periode, `CONFIG`   |
| Gabung SLA OLA                            | `src/gabung-sla-ola.js`               | Gabung output kedua parser                            |
| Bab 1 - Executive Summary                 | `src/bab1/*.js`                       | Gambaran umum, highlight, area perbaikan, rekomendasi |
| Bab 2 - IT Service Management Performance | `src/bab2/*.js`                       | SLA, OLA, statistik tiket, tren SLA, problem, survey  |
| Bab 3 – 5 (belum aktif)                   | `src/bab3/`, `src/bab4/`, `src/bab5/` | Operation & security, data dukung, lampiran           |
| Rakit Word                                | `src/rakit-word.js`                   | Gambar grafik, susun .docx (cover, daftar isi, bab)   |
| Catat Audit                               | `src/catat-audit.js`                  | Baris audit JSON                                      |
| _(disisipkan ke setiap node Bab)_         | `src/lib/helpers.js`                  | Data, rumus, format angka, pembuat blok               |

Node Bab tidak membuat Word secara langsung. Setiap node Bab menghasilkan daftar **blok**
(`h1`, `para`, `table`, `image(chartBar(...))`, dan seterusnya) dalam JSON. **Rakit Word** lalu
menomori judul secara otomatis dan merender blok-blok itu. Jadi, untuk mengubah isi suatu bab,
cukup edit file bab tersebut.

**Contoh — menambah sub-bab di Bab 2:** buat file di `src/bab2/`, daftarkan di `SEMUA_BAB` pada `build.js`, lalu tulis

```js
h2('Judul Sub-bab Baru');
para(`Pada bulan ${periode} terdapat **${fmtNum(incM.length)}** tiket.`);
table(['Kolom A', 'Kolom B'], [['x', '1']], { widths: [3, 1] });
```

**Menambah bab baru:** buat folder `src/bab6/` (file terakhir berisi `return selesai(6, 'Judul');`),
daftarkan di `SEMUA_BAB` dan `BAB_AKTIF` pada `build.js` dan di `NODE_BAB` pada `src/rakit-word.js`.

## Mengubah workflow

1. Ubah file di `src/`. Konfigurasi laporan (judul, klasifikasi, unit, font, target SLA)
   ada di blok `CONFIG` di `src/baca-excel.js`.
2. `node build.js` → menulis `laporan-performance-ti.workflow.json`.
3. Uji lokal tanpa n8n (Node versi di `workflows/.nvmrc`):
   ```sh
   cd workflows && npm ci && npm run verify          # build --check + semua tes
   cd laporan-performance-ti
   TRIGGER_DATE=2026-12-01 node tools/run-local.js hasil.docx ../../local-files/laporan-ti/input/*.xlsx
   node tools/buat-data-tes.js                       # data dummy + kunci jawaban -> local-files/laporan-ti/tes/
   ```
4. Impor ulang semua workflow (termasuk Penanganan Error), lalu restart agar worker memakai versi baru:
   ```sh
   ./scripts/import-workflows.sh --publish
   docker compose restart n8n n8n-worker
   ```

Kode juga bisa diedit langsung di editor n8n, tetapi perubahan itu akan tertimpa saat impor
ulang dari repo. Jadikan folder `src/` sebagai sumber utama. Jika sempat mengedit di editor,
salin perubahannya kembali ke file yang sesuai.

Library yang dipakai Code node (`jszip`, `docx`, `@resvg/resvg-js`) dipasang di image
runner — lihat `config/runners/Dockerfile`.
