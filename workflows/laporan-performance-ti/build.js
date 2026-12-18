// Menyusun laporan-performance-ti.workflow.json dari src/ (node build.js [--check]).
const fs = require('fs');
const path = require('path');

// Isi file di src/
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const helpers = src('lib/helpers.js');

// Node Bab dan file sumbernya; nama harus sama dengan NODE_BAB di src/rakit-word.js
const SEMUA_BAB = [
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

// Nomor bab yang dibuat di laporan
const BAB_AKTIF = [1, 2];
const BAB = SEMUA_BAB.filter((_, i) => BAB_AKTIF.includes(i + 1));

// Kode satu node Bab (gabungan file-filenya)
const kodeBab = (b) => (b.files ? b.files.map(src).join('\n\n') : src(b.file));

let uid = 0;
// ID node yang tetap antar-build
const id = () => `b1f1e3a0-${String(++uid).padStart(4, '0')}-4c1a-9d01-${String(uid).padStart(12, '0')}`;
// Node Code dan node Merge
const code = (name, jsCode, position) => ({
  id: id(),
  name,
  type: 'n8n-nodes-base.code',
  typeVersion: 2,
  position,
  parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode },
});

// Retry untuk node yang mengakses folder SMB/NAS
const RETRY = { retryOnFail: true, maxTries: 3, waitBetweenTries: 5000 };

const X0 = 480;
const DX = 240;
const bacaExcelSrc = src('baca-excel.js');
const merge = (name, position) => ({
  id: id(),
  name,
  type: 'n8n-nodes-base.merge',
  typeVersion: 3,
  position,
  parameters: { mode: 'append' },
});
const nodes = [
  {
    id: id(),
    name: 'Jalankan Manual',
    type: 'n8n-nodes-base.manualTrigger',
    typeVersion: 1,
    position: [0, 220],
    parameters: {},
  },
  // Tanggal 1 setiap bulan pukul 06:00 WIB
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
    name: 'Baca Excel dari SMB Automation',
    type: 'n8n-nodes-base.readWriteFile',
    typeVersion: 1,
    position: [220, 220],
    ...RETRY,
    parameters: {
      operation: 'read',
      fileSelector:
        '/files/report-bmc/Automation/{OLA_Incident,OLA_Work_Order,SLA_Incident,SLA_Work_Order,Survey_Request,Problem_Management}.xlsx',
      options: {},
    },
  },
  code('Baca OLA BMC', `const MODE = 'OLA';\n\n${bacaExcelSrc}`, [X0, 20]),
  code('Baca SLA BMC', `const MODE = 'SLA';\n\n${bacaExcelSrc}`, [X0, 220]),
  merge('Sinkron OLA SLA', [X0 + DX, 120]),
  code('Gabung SLA OLA', src('gabung-sla-ola.js'), [X0 + DX * 2, 100]),
  ...BAB.map((b, i) => code(b.nama, `${helpers}\n${kodeBab(b)}`, [X0 + DX * (i + 3), 100])),
  code('Rakit Word', src('rakit-word.js'), [X0 + DX * (BAB.length + 3), 100]),
];
const xAkhir = X0 + DX * (BAB.length + 3);
nodes.push({
  id: id(),
  name: 'Simpan ke Folder Output',
  type: 'n8n-nodes-base.readWriteFile',
  typeVersion: 1,
  position: [xAkhir, 0],
  ...RETRY,
  parameters: {
    operation: 'write',
    fileName: '=/files/laporan-ti/output/{{ $json.fileName }}',
    dataPropertyName: 'data',
    options: {},
  },
});
nodes.push(code('Catat Audit', src('catat-audit.js'), [xAkhir + DX, 0]));
nodes.push({
  id: id(),
  name: 'Tulis Log Audit',
  type: 'n8n-nodes-base.readWriteFile',
  typeVersion: 1,
  position: [xAkhir + DX * 2, 0],
  ...RETRY,
  parameters: {
    operation: 'write',
    fileName: '/files/audit/laporan-ti.jsonl',
    dataPropertyName: 'data',
    options: { append: true },
  },
});

// Koneksi ke node lain
const link = (to, index = 0) => ({ node: to, type: 'main', index });
const rantai = ['Gabung SLA OLA', ...BAB.map((b) => b.nama), 'Rakit Word'];
const connections = {
  'Jalankan Manual': { main: [[link('Baca Excel dari SMB Automation')]] },
  'Jadwal Bulanan': { main: [[link('Baca Excel dari SMB Automation')]] },
  'Baca Excel dari SMB Automation': { main: [[link('Baca OLA BMC'), link('Baca SLA BMC')]] },
  'Baca OLA BMC': { main: [[link('Sinkron OLA SLA', 0)]] },
  'Baca SLA BMC': { main: [[link('Sinkron OLA SLA', 1)]] },
  'Sinkron OLA SLA': { main: [[link('Gabung SLA OLA')]] },
  'Rakit Word': { main: [[link('Simpan ke Folder Output')]] },
  'Simpan ke Folder Output': { main: [[link('Catat Audit')]] },
  'Catat Audit': { main: [[link('Tulis Log Audit')]] },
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
    width: DX * (BAB.length + 3) + 40,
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
  settings: {
    executionOrder: 'v1',
    timezone: 'Asia/Jakarta',
    errorWorkflow: 'PenangananError1',
    saveDataErrorExecution: 'all',
    saveDataSuccessExecution: 'all',
    saveManualExecutions: true,
    callerPolicy: 'workflowsFromSameOwner',
    executionTimeout: 1800,
  },
  pinData: {},
  active: false,
};
const out = path.join(__dirname, 'laporan-performance-ti.workflow.json');
const isi = JSON.stringify(workflow, null, 2);

// --check: gagal bila JSON belum sinkron dengan src/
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
