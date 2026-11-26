# Spesifikasi Perhitungan per Poin Laporan

Sumber: ketentuan dari tim (tabel "Nama Laporan / Sumber Data / Langkah Pengolahan").
Kolom **Status** membandingkan ketentuan dengan perilaku workflow saat ini.

Legenda status:
- ✅ sesuai ketentuan
- 🔶 sementara memakai pendekatan lain (perlu file sumber yang benar)
- ⬜ belum diisi (data belum masuk workflow)

## Bab 2 — IT Service Management Performance

| No | Poin | Sumber | Ketentuan pengolahan | Output | Status saat ini |
|---|---|---|---|---|---|
| 2.1 | Pencapaian SLA Layanan TI | `\\172.16.9.70\report-bmc` (Excel) | Pivot: filter **OpCat 3**, baris **MeasurementStatus**, nilai count **No. Incident** | diagram | ✅ rumus diterapkan: `MeasurementStatus` dari file SLA; selama file SLA belum ada memakai `SLM Status` (tertulis di catatan sumber data) |
| 2.2.1 | OLA Response Tier 1 | report-bmc | Tiket incident & WO dihitung Met/Missed dari **file SLA incident & WO**, field `MeasurementStatus`, tiket tier 1 **Service Desk** | diagram | ✅ rumus diterapkan (tier dari kolom grup, `CONFIG.tier`) |
| 2.2.2 | OLA Resolution Tier 2 – Kantor Pusat | report-bmc | Met/Missed pada tiket **Kantor Pusat** | diagram | ✅ rumus diterapkan |
| 2.2.3 | OLA Resolution Tier 2 – Daerah | report-bmc | Met/Missed dari file SLA incident & WO, `MeasurementStatus`, tiket **Daop, Divre, Balai Yasa, LRT** | diagram | ✅ rumus diterapkan |
| 2.2.4 | OLA Resolution Tier 3 | report-bmc | Met/Missed pada tiket **tier 3** | diagram | ✅ rumus diterapkan (pola tier 3 perlu dikonfirmasi) |
| 2.3.1 | Jumlah Tiket SR & Incident | report-bmc | Jumlah tiket incident dan WO | diagram | ✅ |
| 2.3.2 | Prioritas Tiket | report-bmc | Jumlah tiket incident & WO per prioritas | tabel | ✅ |
| 2.3.3 | Status Tiket | report-bmc | Jumlah tiket incident & WO per status | tabel | ✅ |
| 2.4.1 | SLA Service Request | report-bmc | Tiket WO per jenis layanan, Met/Missed | tabel | ✅ per `OpCat 1`, status dari `MeasurementStatus` (cadangan `SLM Status`) |
| 2.4.2 | SLA Incident | report-bmc | Tiket incident per kategori, Met/Missed | tabel | ✅ per `OpCat 1`, status dari `MeasurementStatus` (cadangan `SLM Status`) |
| 2.5.1 | OLA Resolution Tier 2 & 3 – Kantor Pusat | report-bmc | Met/Missed per divisi/unit kerja Kantor Pusat | tabel | ✅ rumus diterapkan (unit = grup tiket) |
| 2.5.2 | OLA Resolution Tier 2 – Daerah | report-bmc | Met/Missed per unit Daop & Divre | tabel | ✅ rumus diterapkan (unit = grup tiket) |
| 2.6 | Trend Kinerja SLA | report-bmc | Met/Missed per bulan, Januari – bulan berjalan | diagram | ✅ (terisi untuk bulan yang datanya ada di input) |
| 2.7 | Problem Management | BMC Smart Reporting (smartsis.kai.id) → Browse > Report: *Problem All – Closed* & *Problem All – Open* (.xlsx) | Gabungkan file Closed & Open | — | ✅ rumus diterapkan, menunggu file |
| 2.7.1 | Jumlah Tiket Problem | Smart Reporting | Jumlah per status Open/Closed | diagram | ✅ menunggu file |
| 2.7.2 | Area Problem | Smart Reporting | Jumlah per area problem | tabel | ✅ menunggu file |
| 2.7.3 | Kategori RCA | Smart Reporting | Jumlah per kategori RCA | tabel | ✅ menunggu file |
| 2.8 | Survey Kepuasan Layanan | Report survey tiket BMC (Smart Reporting) | *(ketentuan belum lengkap — teks tersalin dari 2.7.3)* | — | ⬜ |

## Bab 3 — IT Operation & Security Performance

| No | Poin | Sumber | Ketentuan pengolahan | Output | Status saat ini |
|---|---|---|---|---|---|
| 3.1.1 | Pencapaian SLA Jaringan | BMC tiket incident | Durasi = close − open gangguan (menit). **SLA = (1 − durasi/43200) × 100**. Availability jaringan DC = rata-rata SLA / jumlah jenis layanan | Excel | ✅ rumus diterapkan; daftar jenis layanan di `CONFIG.layananJaringan` perlu dikonfirmasi |
| 3.1.1.1 | SLA Jaringan | BMC incident | — | — | ⬜ |
| 3.1.1.2 | SLA Jaringan Intranet & Internet | BMC tiket incident | Sama dengan 3.1.1 | Excel | ✅ |
| 3.1.2 | Pencapaian SLA SOC & End Point Security | BMC + Dashboard Sentinel (.csv), total aset site Kantor Pusat | **SLA = Total Aset Sentinel / Total Aset BMC × 100%** | Excel | ✅ angka diisi di form |
| 3.1.2.1 | Pencapaian SLA SOC | BMC incident | — | — | ⬜ |
| 3.1.2.2 | Pencapaian SLA End Point Security | BMC + Dashboard Sentinel (.csv) | Total Aset Sentinel / Total Aset BMC × 100% | Excel | ✅ angka diisi di form |
| 3.1.3 – 5.x | *(ketentuan belum diterima)* | | | | |

## Lokasi rumus di kode

| Poin | Fungsi / tempat |
|---|---|
| 2.1, 2.4, 2.6 | `statusSla`, `slaOf`, `slaSrcInc`/`slaSrcWo` di `src/lib/helpers.js` |
| 2.2, 2.5 | `grupOf`, `tierOf`, `OLA`, `olaPerUnit` di `src/lib/helpers.js`; aturan di `CONFIG.kolomGrup` / `CONFIG.tier` |
| 2.7 | `PROB`, `KOLOM_PROB`, `probSelesai` di `src/lib/helpers.js` |
| 3.1.1 | `layananDari`, `slaLayanan`, `SLA_JARINGAN` di `src/lib/helpers.js`; daftar layanan di `CONFIG.layananJaringan` |
| 3.1.2.2 | `slaEndPoint` di `src/lib/helpers.js`; angka dari form (Total Aset Sentinel / Total Aset BMC Kantor Pusat) |

## Pertanyaan terbuka

1. **2.1 "Filter: OpCat 3"** — nilai OpCat 3 apa yang difilter (dikecualikan/dipilih)? Misalnya event SOC dikecualikan?
2. **File SLA incident & WO** (field `MeasurementStatus`) — perlu contoh file untuk mengetahui kolom tier/grup/unit.
3. **Tier 1 / Tier 2 / Tier 3** — kolom apa yang menentukan tier (assigned group, support group, nama SVT)?
4. **3.1.1 jenis layanan jaringan** — daftar jenis layanan, pemetaan Intranet vs Internet, dan cara mengenali tiketnya (OpCat 3 / Summary / CI).
5. **2.8 Survey** — kolom dan rumus (rata-rata nilai, distribusi 1–5, per kategori?).
6. Ketentuan untuk 3.1.3 dan seterusnya (Bab 3 lanjutan, Bab 4, Bab 5).
