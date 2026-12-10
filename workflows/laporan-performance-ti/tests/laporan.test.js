// Tes hasil laporan: data dummy dari tools/buat-data-tes.js dijalankan lewat rantai Code node
// yang sama dengan di n8n, lalu angka di Word dicocokkan dengan KUNCI-JAWABAN.txt.
//
// Jalankan dari folder workflows/:  npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const JSZip = require('jszip');
const { jalankanRantai } = require('../tools/jalankan-rantai');

function ambilDedupSlaByIdDariHelpers() {
  const p = path.join(__dirname, '..', 'src', 'lib', 'helpers.js');
  const src = fs.readFileSync(p, 'utf8');
  const m = src.match(/const dedupSlaById = \(rows\) => \{[\s\S]*?\n\};/);
  assert.ok(m, 'Fungsi dedupSlaById tidak ditemukan di helpers.js');

  const mk = new Function(
    'str',
    'statusSla',
    `${m[0]}; return dedupSlaById;`,
  );

  const strFn = (v) => (v === null || v === undefined ? '' : String(v)).trim();
  const statusFn = (r) => {
    const v = strFn(r.MeasurementStatus);
    if (!v) return 'met';
    return /missed/i.test(v) ? 'missed' : 'met';
  };

  return mk(strFn, statusFn);
}

let DIR;
let XLSX;
let KUNCI;

// "2026-11   54   98   49   92,59%   91,84%" -> { '2026-11': { incOps, soc, wo, slaInc, slaSr } }
function bacaKunci(teks) {
  const k = {};
  for (const m of teks.matchAll(/^(\d{4}-\d{2})\s+(\d+)\s+(\d+)\s+(\d+)\s+([\d,]+%)\s+([\d,]+%)/gm)) {
    k[m[1]] = { incOps: +m[2], soc: +m[3], wo: +m[4], slaInc: m[5], slaSr: m[6] };
  }
  return k;
}

// Teks dokumen Word, satu baris per paragraf.
async function teksDocx(buf) {
  const zip = await JSZip.loadAsync(buf);
  const xml = await zip.file('word/document.xml').async('string');
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)]
    .map((p) => [...p[0].matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((t) => t[1]).join(''))
    .join('\n')
    .replace(/&amp;/g, '&');
}

before(() => {
  DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'laporan-ti-tes-'));
  execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'buat-data-tes.js'), DIR], { stdio: 'ignore' });
  XLSX = fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith('.xlsx'))
    .map((f) => path.join(DIR, f));
  KUNCI = bacaKunci(fs.readFileSync(path.join(DIR, 'KUNCI-JAWABAN.txt'), 'utf8'));
  assert.ok(Object.keys(KUNCI).length >= 12, 'KUNCI-JAWABAN.txt tidak terbaca');
});

after(() => {
  if (DIR) fs.rmSync(DIR, { recursive: true, force: true });
});

// Cek kalimat ringkasan eksekutif (Bab 1) berisi angka yang sama dengan kunci jawaban.
function cekAngka(teks, k) {
  assert.ok(
    teks.includes(`SLA Service Request ${k.slaSr} dan SLA Incident ${k.slaInc}`),
    `SLA tidak sesuai kunci (harus SR ${k.slaSr}, INC ${k.slaInc})`,
  );
  assert.ok(
    teks.includes(`${k.wo} tiket Service Request dan ${k.incOps} tiket Incident`),
    `Jumlah tiket tidak sesuai kunci (harus ${k.wo} SR, ${k.incOps} INC)`,
  );
  assert.ok(teks.includes(`${k.soc} event keamanan SOC`), `Jumlah event SOC harus ${k.soc}`);
}

test('jadwal 1 Des 2026 -> laporan November 2026 sesuai kunci jawaban', async () => {
  const { docx, hasil, outputs } = await jalankanRantai({ xlsx: XLSX, triggerDate: '2026-12-01' });
  assert.equal(hasil.sumber, 'jadwal');
  assert.equal(hasil.fileName, 'Laporan_Performance_Layanan_TI_November_2026.docx');
  const meta = outputs['Gabung SLA OLA'][0].json.meta;
  assert.deepEqual([meta.PY, meta.PM], [2026, 11]);
  cekAngka(await teksDocx(docx), KUNCI['2026-11']);
});

test('tiket ganda antar-file dihitung sekali', async () => {
  const { hasil } = await jalankanRantai({ xlsx: XLSX, triggerDate: '2026-12-01' });
  const baris = hasil.log.find((l) => l.includes('export ulang - duplikat'));
  assert.ok(baris, 'File duplikat tidak terbaca');
  assert.match(baris, /\b0 dipakai\b/, `Tiket duplikat ikut terhitung: ${baris}`);
});

test('jadwal 1 Feb 2026 -> laporan Januari 2026 (menyeberang tahun)', async () => {
  const { docx, hasil } = await jalankanRantai({ xlsx: XLSX, triggerDate: '2026-02-01' });
  assert.equal(hasil.fileName, 'Laporan_Performance_Layanan_TI_Januari_2026.docx');
  cekAngka(await teksDocx(docx), KUNCI['2026-01']);
});

test('form dengan periode 2026-10 -> laporan Oktober 2026', async () => {
  const { docx, hasil } = await jalankanRantai({ xlsx: XLSX, form: { 'Periode (YYYY-MM)': '2026-10' } });
  assert.equal(hasil.sumber, 'form');
  assert.equal(hasil.fileName, 'Laporan_Performance_Layanan_TI_Oktober_2026.docx');
  cekAngka(await teksDocx(docx), KUNCI['2026-10']);
});

test('jadwal tanpa data bulan laporan -> gagal dengan pesan jelas (tidak membuat laporan kosong)', async () => {
  await assert.rejects(
    jalankanRantai({ xlsx: XLSX, triggerDate: '2025-11-01' }),
    /Tidak ada tiket untuk periode 2025-10/,
  );
});

test('workflow tidak memanggil layanan luar (data tetap di server)', () => {
  const wf = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'laporan-performance-ti.workflow.json'), 'utf8'));
  const terlarang = ['n8n-nodes-base.httpRequest', 'n8n-nodes-base.webhook', 'n8n-nodes-base.emailSend'];
  for (const n of wf.nodes) {
    assert.ok(!terlarang.includes(n.type), `Node "${n.name}" (${n.type}) mengirim/menerima data dari luar`);
    if (n.type === 'n8n-nodes-base.code') {
      assert.doesNotMatch(
        n.parameters.jsCode,
        /\bfetch\s*\(|require\(\s*['"](https?|net|axios)['"]\)/,
        `Node "${n.name}" melakukan panggilan jaringan`,
      );
    }
  }
});

test('dedup SLA per ID: jumlah tepat, pilih Met terakhir atau Missed terakhir', () => {
  const dedup = ambilDedupSlaByIdDariHelpers();
  const rows = [
    { _id: 'INC-1', MeasurementStatus: 'Met', seq: 1 },
    { _id: 'INC-1', MeasurementStatus: 'Met', seq: 2 },
    { _id: 'INC-2', MeasurementStatus: 'Missed', seq: 1 },
    { _id: 'INC-2', MeasurementStatus: 'Met', seq: 2 },
    { _id: 'INC-3', MeasurementStatus: 'Missed', seq: 1 },
    { _id: 'INC-3', MeasurementStatus: 'Missed', seq: 2 },
    { _id: '', MeasurementStatus: 'Met', seq: 99 },
  ];

  const out = dedup(rows);

  // jumlah harus tepat = jumlah ID valid unik
  assert.equal(out.length, 3, `Jumlah dedup salah, dapat ${out.length}, harus 3`);

  const byId = Object.fromEntries(out.map((r) => [r._id, r]));

  // INC-1: met + met -> met terbaru
  assert.equal(byId['INC-1'].MeasurementStatus, 'Met');
  assert.equal(byId['INC-1'].seq, 2);

  // INC-2: missed + met -> met (terbaru met)
  assert.equal(byId['INC-2'].MeasurementStatus, 'Met');
  assert.equal(byId['INC-2'].seq, 2);

  // INC-3: missed + missed -> missed terbaru
  assert.equal(byId['INC-3'].MeasurementStatus, 'Missed');
  assert.equal(byId['INC-3'].seq, 2);
});
