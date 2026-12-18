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

Workflow memeriksa semua sheet di semua file dan mengenali tipenya dari header
(boleh ada baris judul di atas header):

| Header berisi   | Dipakai sebagai           |
| --------------- | ------------------------- |
| `No. Incident`  | Data incident             |
| `Work Order ID` | Data service request (WO) |

Kolom yang dipakai: `Year`, `Month`, `Submit Date`, `Status`, `Priority`, `Summary`,
`Penyebab`, `Perbaikan`, `Pencegahan`, `OpCat 1/2/3`, `ProCat 2`, `Aplikasi`,
`SLM Status`, `Resolved Date`, `Site Group`, `Detail Note` (hanya baris _Sec. Event_,
_Log Source_, _Threat Category_). Tiket ganda antar-file (nomor tiket sama) dihitung sekali.
Hanya baris sheet (data asli) yang dihitung. Pivot table / pivot cache diabaikan, walaupun
pivot cache memuat lebih banyak baris (mis. `report incident.xlsx`: 2 baris di sheet).

Untuk grafik tren (Januari s.d. bulan laporan), masukkan juga export bulan-bulan sebelumnya.

## Cara angka dihitung

- **Event SOC** = incident dengan `ProCat 2` diawali "Security" dan `OpCat 3` memuat
  "SOC"/"mencurigakan". Event SOC dipisahkan dari statistik incident (seperti
  "Incident tanpa Event SOC" di laporan).
- **SLA** (2.1, 2.4, 2.6, Bab 1, 4.5) = Met ÷ (Met + Missed) dari kolom `MeasurementStatus` file SLA incident/WO,
  setelah dedup per tiket (Met terakhir; jika tidak ada Met, Missed terakhir). Tiket berstatus
  `Detached` atau kosong **tidak** masuk rumus %, tetapi tetap dihitung dalam total/jumlah tiket.
- **OLA** (2.2, 2.5) masih memakai aturan lama: status kosong/selain Missed dihitung Met.
- **Kategori** = `OpCat 1`; **rincian/top 3** = `OpCat 3`; varian penulisan seperti
  "SD-WAN"/"SDWAN" digabung.
- **Gangguan Aplikasi** per kolom `Aplikasi`; analisa diambil dari kolom `Penyebab`/`Perbaikan`.
- **End User** = Gangguan Perangkat di Site Group Kantor Pusat (di luar Locotrack/PIDS/CCTV).
- **Pusdalyan** per `OpCat 2` (PIDS/CCTV/Wifi).
- **Response & Recovery Rate Insiden Siber** = event SOC berstatus Closed/Resolved ÷ total event SOC.

## Bab / sub-bab tanpa data tidak dibuat

Bab atau sub-bab yang belum punya data **tidak dimasukkan** ke laporan. Bagian itu otomatis muncul
begitu datanya ada di Excel input. Penomoran judul dan Daftar Isi menyesuaikan, dan bab yang semua
sub-babnya kosong tidak dibuat. Daftar bagian yang dilewati ada di output node **Rakit Word**
(field `dilewati`).

Sub-bab dianggap berisi data bila ada tabel dengan nilai (selain kosong, `-`, `0`, `…`), grafik
dengan nilai lebih dari 0, atau SLA yang terhitung. Kolom target/program saja tidak dihitung
sebagai data. Teks "Data belum tersedia." dan grafik placeholder juga dihitung kosong.

Bagian yang tidak ada di export BMC (misalnya OLA per tier tanpa grup, Problem Management tanpa file
problem, Survey Kepuasan, utilisasi DC/storage/network, aset TI, facility DC, email/cloud/VPN, lisensi)
akan dilewati sampai datanya tersedia. Agar semua bab tetap dibuat dengan isian kosong untuk dilengkapi
manual, ubah `sembunyikanTanpaData: false` di blok `CONFIG` pada `src/baca-excel.js`.

## Struktur node dan file

```
[Jalankan Manual] ─┬→ [Baca Excel dari SMB Automation] ─┬→ [Baca OLA BMC] ─┐
[Jadwal Bulanan]  ─┘                                     └→ [Baca SLA BMC] ─┴→ [Sinkron OLA SLA] → [Gabung SLA OLA]
                                                                                                    ↓
[Gabung SLA OLA] → [Bab 1] → [Bab 2] → [Bab 3] → [Bab 4] → [Bab 5] → [Rakit Word] → [Simpan]
```

| Node n8n                                    | File sumber                      | Isi                                                          |
| ------------------------------------------- | -------------------------------- | ------------------------------------------------------------ |
| Baca Excel BMC                              | `src/baca-excel.js`              | Baca .xlsx, rapikan data, tentukan periode, `CONFIG`         |
| Bab 1 - Executive Summary                   | `src/bab1-executive-summary.js`  | Gambaran umum, highlight, area perbaikan, rekomendasi        |
| Bab 2 - IT Service Management Performance   | `src/bab2-itsm.js`               | SLA, OLA, statistik tiket, trend SLA, problem, survey        |
| Bab 3 - IT Operation & Security Performance | `src/bab3-operation-security.js` | SLA operasional, tren, top gangguan, DC, network, aset       |
| Bab 4 - Data Dukung                         | `src/bab4-data-dukung.js`        | Tabel pendukung SLA, SOC, incident DC/aplikasi, database     |
| Bab 5 - Data Lampiran                       | `src/bab5-lampiran.js`           | Facility, VM, SOC (lokasi, event, log source), aset, lisensi |
| Rakit Word                                  | `src/rakit-word.js`              | Gambar grafik, susun .docx (cover, daftar isi, bab)          |
| _(disisipkan ke setiap node Bab)_           | `src/lib/helpers.js`             | Data & periode, hitung SLA/top-N, format angka, pembuat blok |

Node Bab tidak membuat Word secara langsung. Setiap node Bab menghasilkan daftar **blok**
(`h1`, `para`, `table`, `image(chartBar(...))`, dan seterusnya) dalam JSON. **Rakit Word** lalu
menomori judul secara otomatis dan merender blok-blok itu. Jadi, untuk mengubah isi suatu bab,
cukup edit file bab tersebut.

**Contoh — menambah sub-bab di Bab 3:** di `src/bab3-operation-security.js` tambahkan

```js
h2('Judul Sub-bab Baru');
para(`Pada bulan ${periode} terdapat **${fmtNum(incM.length)}** tiket.`);
table(['Kolom A', 'Kolom B'], [['x', '1']], { widths: [3, 1] });
```

**Menambah bab baru:** buat `src/bab6-xxx.js` (akhiri dengan `return selesai(6, 'Judul');`),
daftarkan di array `BAB` pada `build.js` dan di `NODE_BAB` pada `src/rakit-word.js`.

## Mengubah workflow

1. Ubah file di `src/`. Konfigurasi laporan (judul, klasifikasi, unit, font, target SLA)
   ada di blok `CONFIG` di `src/baca-excel.js`.
2. `node build.js` → menulis `laporan-performance-ti.workflow.json`.
3. (Opsional) Uji lokal tanpa n8n:
   ```sh
   npm i --prefix /tmp/laporan-deps docx@9.5.1 @resvg/resvg-js@2.6.2 jszip@3.10.1
   DEPS=/tmp/laporan-deps node tools/run-local.js hasil.docx ../../local-files/laporan-ti/input/*.xlsx
   # simulasi trigger jadwal pada tanggal tertentu (-> laporan bulan sebelumnya)
   TRIGGER_DATE=2026-11-01 DEPS=/tmp/laporan-deps node tools/run-local.js hasil.docx ../../local-files/laporan-ti/input/*.xlsx
   # data dummy Nov 2025 – 1 Des 2026 + kunci jawaban angka per bulan
   DEPS=/tmp/laporan-deps node tools/buat-data-tes.js        # -> local-files/laporan-ti/tes/
   TRIGGER_DATE=2026-12-01 DEPS=/tmp/laporan-deps node tools/run-local.js hasil.docx ../../local-files/laporan-ti/tes/*.xlsx
   ```
4. Impor ulang:
   ```sh
   docker cp workflows/laporan-performance-ti/laporan-performance-ti.workflow.json n8n-n8n-1:/tmp/wf.json
   docker exec n8n-n8n-1 n8n import:workflow --input=/tmp/wf.json
   docker exec n8n-n8n-1 n8n publish:workflow --id=LaporanPerfTI001
   docker compose restart n8n n8n-worker   # worker juga, agar tidak memakai versi lama
   ```

Kode juga bisa diedit langsung di editor n8n, tetapi perubahan itu akan tertimpa saat impor
ulang dari repo. Jadikan folder `src/` sebagai sumber utama. Jika sempat mengedit di editor,
salin perubahannya kembali ke file yang sesuai.

Library yang dipakai Code node (`jszip`, `docx`, `@resvg/resvg-js`) dipasang di image
runner — lihat `config/runners/Dockerfile`.
