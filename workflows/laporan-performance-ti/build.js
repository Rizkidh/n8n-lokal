// Menyusun file workflow n8n dari file-file di src/.
// Pemakaian: node build.js           -> menulis laporan-performance-ti.workflow.json
//            node build.js --check   -> hanya cek JSON sudah sinkron dengan src/ (untuk CI)
//
//   src/baca-excel.js                -> node "Baca Excel BMC"
//   src/lib/helpers.js + src/babN-*  -> node "Bab N - ..." (helper disisipkan di atas)
//   src/rakit-word.js                -> node "Rakit Word"
const fs = require('fs');
const path = require('path');

const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const helpers = src('lib/helpers.js');

// Urutan & nama node Bab. Nama harus sama dengan daftar NODE_BAB di src/rakit-word.js.
// `file`  = satu file sumber
// `files` = gabungan beberapa file (dipakai untuk Bab 2 per sub-bab)
const BAB = [
  {
    nama: 'Bab 1 - Executive Summary',
    files: [
      'bab1/00-awal.js',
      'bab1/1.1-gambaran-umum.js',
      'bab1/1.2-highlight-kinerja.js',
      'bab1/1.3-area-perbaikan.js',
      'bab1/1.4-rekomendasi-dan-rencana-perbaikan.js',
      'bab1/99-akhir.js',
    ],
  },
  {
    nama: 'Bab 2 - IT Service Management Performance',
    files: [
      'bab2/00-awal.js',
      'bab2/2.1-pencapaian-sla-layanan-ti.js',
      'bab2/2.2-pencapaian-ola-response-dan-ola-resolution.js',
      'bab2/2.3-statistik-tiket.js',
      'bab2/2.4-detail-sla-kategori-layanan-ti.js',
      'bab2/2.5-detail-ola-resolution-tier.js',
      'bab2/2.6-trend-kinerja-sla.js',
      'bab2/2.7-problem-management.js',
      'bab2/2.8-survey-kepuasan-layanan.js',
      'bab2/99-akhir.js',
    ],
  },
  {
    nama: 'Bab 3 - IT Operation & Security Performance',
    files: [
      'bab3/00-awal.js',
      'bab3/3.1-pencapaian-sla.js',
      'bab3/3.2-tren-tiket-incident-dan-srm.js',
      'bab3/3.3-top-5-gangguan-aplikasi.js',
      'bab3/3.4-top-5-gangguan-jaringan.js',
      'bab3/3.5-top-5-gangguan-end-user.js',
      'bab3/3.6-top-5-gangguan-locotrack.js',
      'bab3/3.7-top-3-trouble-ticket-pusdalyan.js',
      'bab3/3.8-perbandingan-usage-infrastruktur-dc.js',
      'bab3/3.9-perbandingan-utilization-network.js',
      'bab3/3.10-aset-ti.js',
      'bab3/99-akhir.js',
    ],
  },
  {
    nama: 'Bab 4 - Data Dukung',
    files: [
      'bab4/00-awal.js',
      'bab4/4.1-data-dukung-sla-jaringan.js',
      'bab4/4.2-data-dukung-sla-end-point-security.js',
      'bab4/4.3-data-dukung-sla-response-recovery-insiden-siber.js',
      'bab4/4.4-data-dukung-sla-infrastruktur-dca.js',
      'bab4/4.5-data-dukung-sla-aplikasi.js',
      'bab4/4.6-data-dukung-sla-database.js',
      'bab4/4.7-data-dukung-sla-service-desk.js',
      'bab4/4.8-data-dukung-sla-end-user-support.js',
      'bab4/99-akhir.js',
    ],
  },
  {
    nama: 'Bab 5 - Data Lampiran',
    files: [
      'bab5/00-awal.js',
      'bab5/5.1-lampiran-aplikasi-email.js',
      'bab5/5.2-lampiran-cloud.js',
      'bab5/5.3-facility-report-data-center-azb.js',
      'bab5/5.4-top-5-vm-cpu-dan-memory.js',
      'bab5/5.5-lokasi-yang-terinfeksi-di-internal.js',
      'bab5/5.6-top-5-event.js',
      'bab5/5.7-top-5-log-source-attack.js',
      'bab5/5.8-lampiran-vpn.js',
      'bab5/5.9-data-penjagaan-penginputan-asset.js',
      'bab5/5.10-data-jumlah-asset-versi-bcm.js',
      'bab5/5.11-data-penggunaan-lisensi.js',
      'bab5/99-akhir.js',
    ],
  },
];
const kodeBab = (b) => (b.files ? b.files.map(src).join('\n\n') : src(b.file));

let uid = 0;
const id = () => `b1f1e3a0-${String(++uid).padStart(4, '0')}-4c1a-9d01-${String(uid).padStart(12, '0')}`;
const code = (name, jsCode, position) => ({
  id: id(),
  name,
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position,
  parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode },
});

const X0 = 480;
const DX = 240;
const nodes = [
  {
    id: id(),
    name: 'Form Upload Excel',
    type: 'n8n-nodes-base.formTrigger',
    typeVersion: 2.3,
    position: [0, 0],
    webhookId: '7d0e9c52-6b1a-4f7e-9a51-3c1d2e4f5a61',
    parameters: {
      formTitle: 'Laporan Performance Layanan TI',
      formDescription:
        'Unggah export BMC (report incident, report work order, dll. dalam format .xlsx). File Word laporan akan diunduh otomatis setelah diproses.',
      formFields: {
        values: [
          {
            fieldLabel: 'File Excel',
            fieldType: 'file',
            multipleFiles: true,
            acceptFileTypes: '.xlsx',
            requiredField: true,
          },
          {
            fieldLabel: 'Periode (YYYY-MM)',
            fieldType: 'text',
            placeholder: 'Kosongkan = bulan terbaru pada data, mis. 2026-10',
          },
          {
            fieldLabel: 'Total Aset Sentinel',
            fieldType: 'number',
            placeholder: 'Untuk SLA End Point Security (opsional)',
          },
          {
            fieldLabel: 'Total Aset BMC Kantor Pusat',
            fieldType: 'number',
            placeholder: 'Untuk SLA End Point Security (opsional)',
          },
        ],
      },
      options: { path: 'laporan-performance-ti', buttonLabel: 'Buat Laporan', appendAttribution: false },
    },
  },
  {
    id: id(),
    name: 'Jalankan Manual',
    type: 'n8n-nodes-base.manualTrigger',
    typeVersion: 1,
    position: [0, 220],
    parameters: {},
  },
  // Tanggal 1 setiap bulan pukul 06:00 WIB -> laporan bulan sebelumnya (lihat src/baca-excel.js)
  {
    id: id(),
    name: 'Jadwal Bulanan',
    type: 'n8n-nodes-base.scheduleTrigger',
    typeVersion: 1.2,
    position: [0, 400],
    parameters: { rule: { interval: [{ field: 'cronExpression', expression: '0 6 1 * *' }] } },
  },
  {
    id: id(),
    name: 'Baca Excel dari Folder Input',
    type: 'n8n-nodes-base.readWriteFile',
    typeVersion: 1,
    position: [220, 220],
    parameters: { operation: 'read', fileSelector: '/files/laporan-ti/input/*.xlsx', options: {} },
  },
  code('Baca Excel BMC', src('baca-excel.js'), [X0, 100]),
  ...BAB.map((b, i) => code(b.nama, `${helpers}\n${kodeBab(b)}`, [X0 + DX * (i + 1), 100])),
  code('Rakit Word', src('rakit-word.js'), [X0 + DX * (BAB.length + 1), 100]),
];
const xAkhir = X0 + DX * (BAB.length + 2);
nodes.push(
  {
    id: id(),
    name: 'Simpan ke Folder Output',
    type: 'n8n-nodes-base.readWriteFile',
    typeVersion: 1,
    position: [xAkhir, 0],
    parameters: {
      operation: 'write',
      fileName: '=/files/laporan-ti/output/{{ $json.fileName }}',
      dataPropertyName: 'data',
      options: {},
    },
  },
  {
    id: id(),
    name: 'Dari Form?',
    type: 'n8n-nodes-base.if',
    typeVersion: 2.2,
    position: [xAkhir, 220],
    parameters: {
      conditions: {
        options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 },
        conditions: [
          {
            id: 'c1',
            leftValue: '={{ $json.sumber }}',
            rightValue: 'form',
            operator: { type: 'string', operation: 'equals' },
          },
        ],
        combinator: 'and',
      },
      options: {},
    },
  },
  {
    id: id(),
    name: 'Unduh Laporan',
    type: 'n8n-nodes-base.form',
    typeVersion: 2.3,
    position: [xAkhir + DX, 200],
    webhookId: '7d0e9c52-6b1a-4f7e-9a51-3c1d2e4f5a62',
    parameters: {
      operation: 'completion',
      respondWith: 'returnBinary',
      completionTitle: 'Laporan selesai dibuat',
      completionMessage: '=File {{ $json.fileName }} sedang diunduh. Salinan juga tersimpan di folder output.',
      inputDataFieldName: 'data',
      options: {},
    },
  },
);

const link = (to) => ({ node: to, type: 'main', index: 0 });
const rantai = ['Baca Excel BMC', ...BAB.map((b) => b.nama), 'Rakit Word'];
const connections = {
  'Form Upload Excel': { main: [[link('Baca Excel BMC')]] },
  'Jalankan Manual': { main: [[link('Baca Excel dari Folder Input')]] },
  'Jadwal Bulanan': { main: [[link('Baca Excel dari Folder Input')]] },
  'Baca Excel dari Folder Input': { main: [[link('Baca Excel BMC')]] },
  'Rakit Word': { main: [[link('Simpan ke Folder Output'), link('Dari Form?')]] },
  'Dari Form?': { main: [[link('Unduh Laporan')], []] },
};
for (let i = 0; i < rantai.length - 1; i++) connections[rantai[i]] = { main: [[link(rantai[i + 1])]] };

// Catatan di canvas
nodes.push({
  id: id(),
  name: 'Catatan',
  type: 'n8n-nodes-base.stickyNote',
  typeVersion: 1,
  position: [X0 - 20, -260],
  parameters: {
    width: DX * (BAB.length + 2) + 40,
    height: 220,
    content:
      '## Laporan Performance Layanan TI\nSetiap node Bab mengolah satu bab laporan dan menghasilkan blok isi. **Rakit Word** menggambar grafik dan menyusun .docx.\n\nKode sumber: `workflows/laporan-performance-ti/src/` — ubah di file lalu `node build.js` dan impor ulang. Bagian HELPER BERSAMA di atas node Bab berasal dari `src/lib/helpers.js`.',
  },
});

const workflow = {
  id: 'LaporanPerfTI001',
  name: 'Laporan Performance Layanan TI (Excel BMC → Word)',
  nodes,
  connections,
  settings: { executionOrder: 'v1', timezone: 'Asia/Jakarta' },
  pinData: {},
  active: false,
};
const out = path.join(__dirname, 'laporan-performance-ti.workflow.json');
const isi = JSON.stringify(workflow, null, 2);

// --check: hanya bandingkan, tidak menulis. Gagal (exit 1) bila JSON yang ter-commit
// tidak sama dengan hasil build dari src/ (artinya lupa menjalankan `node build.js`).
if (process.argv.includes('--check')) {
  const lama = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (lama !== isi) {
    console.error(
      `TIDAK SINKRON: ${path.relative(process.cwd(), out)} berbeda dengan hasil build dari src/. Jalankan \`node build.js\` lalu commit.`,
    );
    process.exit(1);
  }
  console.log('Sinkron:', out);
} else {
  fs.writeFileSync(out, isi);
  console.log('Workflow ditulis:', out);
}
