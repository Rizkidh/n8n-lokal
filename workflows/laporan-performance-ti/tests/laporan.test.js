// Tes laporan: data dummy (tools/buat-data-tes.js) dibandingkan dengan KUNCI-JAWABAN.txt (npm test).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const JSZip = require('jszip');
const { jalankanRantai } = require('../tools/jalankan-rantai');

// statusSla, slaOf dan dedupSlaById asli dari helpers.js
function ambilFungsiSlaDariHelpers() {
  const p = path.join(__dirname, '..', 'src', 'lib', 'helpers.js');
  const src = fs.readFileSync(p, 'utf8');
  const ambil = (nama) => {
    const m = src.match(new RegExp(`const ${nama} = \\(r(ows)?\\) => \\{[\\s\\S]*?\\n\\};`));
    assert.ok(m, `Fungsi ${nama} tidak ditemukan di helpers.js`);
    return m[0];
  };
  const mk = new Function(
    'str',
    're',
    'CONFIG',
    `${ambil('statusSla')}; ${ambil('slaOf')}; ${ambil('dedupSlaById')}; return { statusSla, slaOf, dedupSlaById };`,
  );
  const strFn = (v) => (v === null || v === undefined ? '' : String(v)).trim();
  return mk(strFn, (pola) => new RegExp(pola, 'i'), {
    kolomStatusSla: ['MeasurementStatus', 'Measurement Status'],
    polaMissed: 'missed|breach',
  });
}
const ambilDedupSlaByIdDariHelpers = () => ambilFungsiSlaDariHelpers().dedupSlaById;

let DIR;
let XLSX;
let KUNCI;

// Isi KUNCI-JAWABAN.txt per bulan: { incOps, soc, wo, slaInc, slaSr }
function bacaKunci(teks) {
  const k = {};
  for (const m of teks.matchAll(/^(\d{4}-\d{2})\s+(\d+)\s+(\d+)\s+(\d+)\s+([\d,]+%)\s+([\d,]+%)/gm)) {
    k[m[1]] = { incOps: +m[2], soc: +m[3], wo: +m[4], slaInc: m[5], slaSr: m[6] };
  }
  return k;
}

// Teks dokumen Word, satu baris per paragraf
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

// Angka di ringkasan Bab 1 sama dengan kunci jawaban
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
  assert.equal(out.length, 3, `Jumlah dedup salah, dapat ${out.length}, harus 3`);

  const byId = Object.fromEntries(out.map((r) => [r._id, r]));
  assert.equal(byId['INC-1'].MeasurementStatus, 'Met');
  assert.equal(byId['INC-1'].seq, 2);
  assert.equal(byId['INC-2'].MeasurementStatus, 'Met');
  assert.equal(byId['INC-2'].seq, 2);
  assert.equal(byId['INC-3'].MeasurementStatus, 'Missed');
  assert.equal(byId['INC-3'].seq, 2);
});

test('SLA: Detached & kosong tidak masuk % SLA, tetap masuk total tiket', () => {
  const { slaOf, dedupSlaById } = ambilFungsiSlaDariHelpers();
  const rows = [
    { _id: 'A', MeasurementStatus: 'Met' },
    { _id: 'B', MeasurementStatus: 'Missed', seq: 1 },
    { _id: 'B', MeasurementStatus: 'Detached', seq: 2 },
    { _id: 'C', MeasurementStatus: 'Detached', seq: 1 },
    { _id: 'C', MeasurementStatus: 'Met', seq: 2 },
    { _id: 'D', MeasurementStatus: 'Detached' },
    { _id: 'E', MeasurementStatus: '' },
    { _id: 'F' },
  ];
  const out = dedupSlaById(rows);
  assert.equal(out.length, 6);
  const byId = Object.fromEntries(out.map((r) => [r._id, r]));
  assert.equal(byId.B.MeasurementStatus, 'Missed');
  assert.equal(byId.C.MeasurementStatus, 'Met');

  const s = slaOf(out);
  assert.deepEqual({ ...s, pct: Math.round(s.pct * 100) / 100 }, { pct: 66.67, met: 2, miss: 1, lain: 3, total: 6 });
  assert.equal(slaOf([{ MeasurementStatus: 'Detached' }]).pct, null);
  assert.equal(slaOf([]), null);
});

test('OLA 2.2.1: dedup per Duplicate Check, Met mengalahkan Missed, %OLA = Met/(Met+Missed)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'lib', 'helpers.js'), 'utf8');
  const ambil = (re, nama) => {
    const m = src.match(re);
    assert.ok(m, `${nama} tidak ditemukan di helpers.js`);
    return m[0];
  };
  const kode = [
    ambil(/const statusOlaFile = \(r\) => \{[\s\S]*?\n\};/, 'statusOlaFile'),
    ambil(/const kunciDuplicateCheck = .*;/, 'kunciDuplicateCheck'),
    ambil(/const olaDuplicateCheckOf = \(rows\) => \{[\s\S]*?\n\};/, 'olaDuplicateCheckOf'),
  ].join('\n');
  const olaDuplicateCheckOf = new Function('str', 're', 'CONFIG', `${kode}; return olaDuplicateCheckOf;`)(
    (v) => (v === null || v === undefined ? '' : String(v)).trim(),
    (pola) => new RegExp(pola, 'i'),
    { kolomStatusSla: ['MeasurementStatus', 'Measurement Status'], polaMissed: 'missed|breach' },
  );

  const rows = [
    { 'Duplicate Check': 'INC1 SVT-A', MeasurementStatus: 'Missed' },
    { 'Duplicate Check': 'INC1 SVT-A', MeasurementStatus: 'Met' },
    { 'Duplicate Check': 'INC2 SVT-A', MeasurementStatus: 'Met' },
    { 'Duplicate Check': 'INC2 SVT-A', MeasurementStatus: 'Met' },
    { 'Duplicate Check': 'INC3 SVT-A', MeasurementStatus: 'Missed' },
    { 'Duplicate Check': 'INC3 SVT-A', MeasurementStatus: 'Missed' },
    { 'Duplicate Check': 'INC3 SVT-B', MeasurementStatus: 'Met' },
    { 'Duplicate Check': 'INC4 SVT-A', MeasurementStatus: 'Detached' },
    { _id: 'INC5', SVTTitle: 'SVT-A', MeasurementStatus: 'Met' },
    { _id: 'INC5', SVTTitle: 'SVT-A', MeasurementStatus: 'Missed' },
  ];
  const s = olaDuplicateCheckOf(rows);
  assert.deepEqual({ ...s, pct: Math.round(s.pct * 100) / 100 }, { pct: 80, met: 4, miss: 1 });
  assert.equal(olaDuplicateCheckOf([{ 'Duplicate Check': 'X', MeasurementStatus: 'Detached' }]), null);
  assert.equal(olaDuplicateCheckOf([]), null);
});

// Menjalankan kode Code node dengan $, $input, $workflow dan $execution tiruan
function jalankanKodeNode(file, { $ = () => ({}), input = [], workflow = {}, execution = {} }) {
  const kode = fs.readFileSync(path.join(__dirname, '..', '..', file), 'utf8');
  const $input = { first: () => input[0], all: () => input };
  return new Function('$', '$input', '$workflow', '$execution', kode)($, $input, workflow, execution);
}

test('Catat Audit: satu baris JSON berisi input, jumlah baris dan hash output', () => {
  const data = {
    'Gabung SLA OLA': {
      json: {
        meta: {
          PY: 2026,
          PM: 11,
          sumber: 'jadwal',
          log: ['ok'],
          fileInput: [{ nama: 'OLA_Incident.xlsx', sha256: 'abc' }],
        },
        incOps: [1, 2],
        olaInc: [1],
      },
    },
    'Rakit Word': { json: { fileName: 'Laporan.docx', ukuran: 10, sha256: 'def', bab: ['1. A'] } },
  };
  const [out] = jalankanKodeNode('laporan-performance-ti/src/catat-audit.js', {
    $: (n) => ({ first: () => data[n] }),
    workflow: { id: 'LaporanPerfTI001', name: 'Laporan' },
    execution: { id: '42', mode: 'trigger' },
  });
  const baris = Buffer.from(out.binary.data.data, 'base64').toString();
  assert.ok(baris.endsWith('\n') && !baris.trimEnd().includes('\n'), 'harus tepat satu baris JSONL');
  const j = JSON.parse(baris);
  assert.equal(j.status, 'sukses');
  assert.equal(j.periode, '2026-11');
  assert.equal(j.eksekusi.id, '42');
  assert.equal(j.input[0].sha256, 'abc');
  assert.equal(j.jumlahBaris.incOps, 2);
  assert.equal(j.jumlahBaris.survey, 0);
  assert.equal(j.output.sha256, 'def');
});

test('Catat Error: satu baris JSON berisi workflow, eksekusi dan pesan error', () => {
  const [out] = jalankanKodeNode('penanganan-error/src/catat-error.js', {
    input: [
      {
        json: {
          workflow: { id: 'LaporanPerfTI001', name: 'Laporan' },
          execution: {
            id: '7',
            mode: 'trigger',
            lastNodeExecuted: 'Baca OLA BMC',
            error: { message: 'File tidak ada', stack: 'x' },
          },
        },
      },
    ],
  });
  const j = JSON.parse(Buffer.from(out.binary.data.data, 'base64').toString());
  assert.equal(j.status, 'gagal');
  assert.equal(j.workflow.id, 'LaporanPerfTI001');
  assert.equal(j.eksekusi.id, '7');
  assert.equal(j.nodeTerakhir, 'Baca OLA BMC');
  assert.equal(j.error.pesan, 'File tidak ada');
});
