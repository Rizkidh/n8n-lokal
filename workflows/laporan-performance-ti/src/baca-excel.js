// =============================================================================
// Node n8n : "Baca Excel BMC"
//
// Membaca satu atau lebih file .xlsx (export BMC Remedy) dari binary input:
//   - sheet ber-header "No. Incident"  -> data incident
//   - sheet ber-header "Work Order ID" -> data work order / service request
//   - sheet ber-header "MeasurementStatus" -> file SLA incident / WO
//   - sheet ber-header "Problem ID" dsb.  -> tiket problem (Smart Reporting)
// Data diambil hanya dari baris sheet (data asli). Pivot table/pivot cache diabaikan,
// walaupun pivot cache memuat lebih banyak baris daripada sheet.
//
// Output (1 item):
//   config  : pengaturan laporan (dipakai semua bab & Rakit Word)
//   meta    : periode laporan (PY, PM), sumber (form/manual), log pembacaan
//   incOps  : incident operasional (tanpa event SOC)
//   soc     : event SOC (kolom ringkas)
//   wo      : work order / service request
//   slaInc  : baris file SLA incident (MeasurementStatus), tanpa event SOC
//   slaWo   : baris file SLA work order (MeasurementStatus)
//   problem : tiket problem (gabungan file Closed & Open)
// Tanggal dikirim sebagai teks ISO.
// =============================================================================

const MODE_AKTIF = (() => {
  try {
    return typeof MODE !== 'undefined' ? MODE : 'ALL'; // ALL | OLA | SLA
  } catch (e) {
    return 'ALL';
  }
})();
const JSZip = require('jszip');

// ----------------------------------------------------------------------------
// Konfigurasi laporan (dipakai semua node berikutnya)
// Aturan rumus mengikuti SPESIFIKASI.md. Pola ditulis sebagai teks regex
// (tidak peka huruf besar/kecil) agar bisa dikirim ke node Bab.
// ----------------------------------------------------------------------------
const CONFIG = {
  judul: 'LAPORAN PERFORMANCE LAYANAN TI',
  klasifikasi: 'RAHASIA',
  unit: 'IT Operation & Security',
  targetSlaItsm: 95, // batas bawah SLA kategori yang dianggap "perlu perhatian"
  font: 'Calibri',
  warnaHeaderTabel: '44546A',
  kosong: 'Data belum tersedia.',
  // true  = bab/sub-bab tanpa data tidak dibuat; muncul otomatis setelah datanya ada di Excel.
  // false = semua bab/sub-bab tetap dibuat dengan isian kosong untuk dilengkapi manual.
  // Fokus saat ini: Bab 2 harus tetap tampil walau data kosong.
  sembunyikanTanpaData: false,

  // 2.1 / 2.4 / 2.6 — status SLA hanya dari MeasurementStatus di file SLA incident & WO.
  // Prioritas sumber SLA:
  //   1) file bernama SLA_Incident*.xlsx / SLA_Work_Order*.xlsx (jika ada)
  //   2) fallback deteksi header MeasurementStatus seperti sebelumnya
  // Jika MeasurementStatus kosong/tidak ada pada tiket, diperlakukan sebagai Met.
  kolomStatusSla: ['MeasurementStatus', 'Measurement Status'],
  polaMet: '^met$|within',
  polaMissed: 'missed|breach',

  // 2.2 / 2.5 — OLA per tier. Grup penanggung jawab tiket diambil dari kolom pertama
  // yang terisi di daftar ini, lalu diklasifikasikan dengan pola tier.
  kolomGrup: ['Assigned Group', 'Support Group', 'Assignee Group', 'Resolved By', 'Completed by', 'Assignee'],
  tier: {
    tier1: 'service ?desk', // Tier 1: Service Desk
    daerah: 'daop|divre|sub ?divre|balai ?yasa|lrt', // Tier 2 Daerah: Daop, Divre, Balai Yasa, LRT
    tier3: 'tier ?3|vendor|principal|developer|development', // Tier 3
    // selain di atas = Tier 2 Kantor Pusat
  },

  // 3.1.1 — SLA Jaringan: durasi (menit) = close − open gangguan,
  // SLA layanan = (1 − durasi/menitSebulan) × 100, availability = rata-rata SLA semua jenis layanan.
  menitSebulan: 43200,
  // Jenis layanan jaringan DC. Tiket kategori Network dicocokkan ke layanan PERTAMA yang
  // semua kataKunci-nya ditemukan di Summary / OpCat 3 / Penyebab. Sesuaikan daftar ini.
  layananJaringan: [
    {
      nama: 'Metronet DCC (DCI) - DCD (BDx) link 1 Lintasarta',
      kelompok: 'Intranet',
      kataKunci: ['metronet', 'lintasarta', '(dci|dcc).*(dcd|bdx)'],
    },
    {
      nama: 'Metronet DCC (DCI) - DCD (BDx) link 2 Iforte',
      kelompok: 'Intranet',
      kataKunci: ['metronet', 'iforte', '(dci|dcc).*(dcd|bdx)'],
    },
    {
      nama: 'Metronet DC (KP) - DCC (DCI) link 1 Lintasarta',
      kelompok: 'Intranet',
      kataKunci: ['metronet', 'lintasarta', 'dci|dcc'],
    },
    {
      nama: 'Metronet DC (KP) - DCC (DCI) link 2 Iforte',
      kelompok: 'Intranet',
      kataKunci: ['metronet', 'iforte', 'dci|dcc'],
    },
    {
      nama: 'Metronet DC (KP) - DCD (BDx) link 1 Lintasarta',
      kelompok: 'Intranet',
      kataKunci: ['metronet', 'lintasarta', 'dcd|bdx'],
    },
    {
      nama: 'Metronet DC (KP) - DCD (BDx) link 2 Iforte',
      kelompok: 'Intranet',
      kataKunci: ['metronet', 'iforte', 'dcd|bdx'],
    },
    {
      nama: 'Metronet DC (KP) - Telkomsel Main Lintasarta',
      kelompok: 'Intranet',
      kataKunci: ['telkomsel', 'lintasarta'],
    },
    { nama: 'Metronet DC (KP) - Telkomsel Backup Iforte', kelompok: 'Intranet', kataKunci: ['telkomsel', 'iforte'] },
    { nama: 'IP Transit DC (KP) Lintasarta', kelompok: 'Internet', kataKunci: ['ip ?transit', 'lintasarta'] },
    { nama: 'IP Transit DCC (DCI) CBN', kelompok: 'Internet', kataKunci: ['ip ?transit', 'cbn'] },
    { nama: 'Internet Dedicated DC (KP) Fiberstar', kelompok: 'Internet', kataKunci: ['fiberstar'] },
    {
      nama: 'Internet Dedicated DCC (DCI) Lintasarta',
      kelompok: 'Internet',
      kataKunci: ['internet', 'lintasarta', 'dci|dcc'],
    },
    {
      nama: 'Internet Dedicated DCD (BDx) Lintasarta',
      kelompok: 'Internet',
      kataKunci: ['internet', 'lintasarta', 'dcd|bdx'],
    },
    { nama: 'Internet Dedicated DCD (BDx) Iforte', kelompok: 'Internet', kataKunci: ['internet', 'iforte', 'dcd|bdx'] },
  ],
};

// ----------------------------------------------------------------------------
// 1. Kumpulkan file input
// ----------------------------------------------------------------------------
const items = $input.all();
const files = [];
for (let i = 0; i < items.length; i++) {
  const bin = items[i].binary || {};
  for (const key of Object.keys(bin)) {
    const meta = bin[key];
    const name = meta.fileName || key;
    if (!/\.xlsx$/i.test(name) && !/spreadsheetml/.test(meta.mimeType || '')) continue;
    if (/^~\$/.test(name.split('/').pop())) continue; // file kunci Excel (~$...xlsx) saat file sedang dibuka
    files.push({ name, buf: await this.helpers.getBinaryDataBuffer(i, key) });
  }
}
if (!files.length) throw new Error('Tidak ada file .xlsx pada input. Unggah export BMC (incident / work order).');

const formJson = items[0].json || {};
// Dijalankan oleh node "Jadwal Bulanan"? (referensi ke node yang tidak jalan akan error)
let dariJadwal = false;
try {
  dariJadwal = !!$('Jadwal Bulanan').first();
} catch (e) {
  dariJadwal = false;
}
const sumber = dariJadwal ? 'jadwal' : 'submittedAt' in formJson || 'formMode' in formJson ? 'form' : 'manual';
const periodeInput = String(Object.entries(formJson).find(([k]) => /periode/i.test(k))?.[1] || '').trim();
// 3.1.2.2 — SLA End Point Security = Total Aset Sentinel / Total Aset BMC × 100% (isian form)
const angkaForm = (re) => {
  const v = Object.entries(formJson).find(([k]) => re.test(k))?.[1];
  const n = Number(String(v ?? '').replace(/[^0-9.]/g, ''));
  return v !== undefined && v !== '' && !Number.isNaN(n) ? n : null;
};
const manual = { asetSentinel: angkaForm(/sentinel/i), asetBmc: angkaForm(/aset bmc/i) };

// ----------------------------------------------------------------------------
// 2. Pembaca XLSX (streaming, hemat memori)
// ----------------------------------------------------------------------------
const decodeXml = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&')
    .replace(/_x([0-9A-Fa-f]{4})_/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\r/g, '');

const colIndex = (ref) => {
  const letters = ref.replace(/[0-9]/g, '');
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

function streamEntry(zip, path, endTag, onRecord) {
  const f = zip.file(path);
  if (!f) return Promise.resolve(false);
  return new Promise((resolve, reject) => {
    let buf = '';
    f.internalStream('string')
      .on('data', (chunk) => {
        buf += chunk;
        let idx;
        while ((idx = buf.indexOf(endTag)) !== -1) {
          onRecord(buf.slice(0, idx + endTag.length));
          buf = buf.slice(idx + endTag.length);
        }
      })
      .on('error', reject)
      .on('end', () => resolve(true))
      .resume();
  });
}

// Detail Note sangat panjang; yang dipakai hanya beberapa baris kunci (event SOC).
const ringkasNote = (s) => {
  if (!s) return '';
  const ambil = (re) => (s.match(re) || [])[1]?.trim() || '';
  const ev = ambil(/Sec\.?\s*Event\s*:\s*([^\n]+)/i);
  const log = ambil(/(?:Log Source|Source Log)\s*:\s*([^\n]+)/i);
  const cat = ambil(/Threat Category\s*:\s*([^\n]+)/i);
  return ev || log || cat ? JSON.stringify({ ev, log, cat }) : '';
};

const isNoteCol = (h) => /^detail note$/i.test(h || '');

async function readSheetRows(zip, path) {
  const rows = [];
  await streamEntry(zip, path, '</row>', (chunk) => {
    const start = chunk.lastIndexOf('<row');
    if (start < 0) return;
    const rowXml = chunk.slice(start);
    const cells = [];
    const re = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let m;
    while ((m = re.exec(rowXml))) {
      const attrs = m[1];
      const inner = m[2] || '';
      const ref = (attrs.match(/\br="([A-Z]+)\d*"/) || [])[1];
      const t = (attrs.match(/\bt="([^"]+)"/) || [])[1] || 'n';
      let v;
      if (t === 'inlineStr') v = decodeXml([...inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join(''));
      else {
        const raw = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        if (raw === undefined) continue;
        v =
          t === 's' ? { sst: +raw } : t === 'str' || t === 'e' ? decodeXml(raw) : t === 'b' ? raw === '1' : Number(raw);
      }
      cells[ref ? colIndex(ref) : cells.length] = v;
    }
    rows.push(cells);
  });
  return rows;
}

async function loadSharedStrings(zip, needed) {
  const map = new Map();
  if (!needed.size) return map;
  let i = 0;
  await streamEntry(zip, 'xl/sharedStrings.xml', '</si>', (chunk) => {
    const idx = i++;
    if (!needed.has(idx)) return;
    const si = chunk.slice(chunk.lastIndexOf('<si'));
    const text = decodeXml(
      [...si.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join(''),
    );
    map.set(idx, needed.get(idx) === 'note' ? ringkasNote(text) : text);
  });
  return map;
}

// Tipe data dikenali dari header (dan nama file/sheet sebagai petunjuk tambahan):
//   problem       : ada kolom ID problem (Problem ID / Problem Investigation ID / No. Problem)
//   sla-incident  : ada MeasurementStatus + No. Incident (file SLA/OLA incident)
//   sla-wo        : ada MeasurementStatus + Work Order ID (file SLA/OLA WO)
//   incident      : ada No. Incident
//   workorder     : ada Work Order ID
const KOLOM_ID_PROBLEM = /^(problem( investigation)? id|no\.? ?problem|problem number|pbi id)$/i;
const KOLOM_ID_INC = /^(no\.? ?incident|incident id|incident number|incident no|inc id)$/i;
const KOLOM_ID_WO = /^(work order id|wo id|workorder id|work order number|wo number)$/i;
const fileBasename = (p) => String(p || '').split('/').pop() || '';
const fileStem = (p) => fileBasename(p).replace(/\.xlsx$/i, '');
const normFileStem = (p) => fileStem(p).toLowerCase().replace(/[^a-z0-9]/g, '');
const isNamedSlaIncident = (name) => /slaincident/.test(normFileStem(name));
const isNamedSlaWorkOrder = (name) => /slaworkorder/.test(normFileStem(name));
const fileAllowedByMode = (name) => {
  if (MODE_AKTIF === 'SLA') return isNamedSlaIncident(name) || isNamedSlaWorkOrder(name);
  if (MODE_AKTIF === 'OLA') return !(isNamedSlaIncident(name) || isNamedSlaWorkOrder(name));
  return true;
};
const tipeAllowedByMode = (tipe) => {
  // MODE=SLA: hanya sheet SLA (MeasurementStatus)
  if (MODE_AKTIF === 'SLA') return tipe === 'sla-incident' || tipe === 'sla-wo';
  // MODE=OLA: file sudah difilter by nama (bukan SLA_Incident/SLA_Work_Order),
  // jadi semua tipe dari file OLA/incident/WO boleh diproses, termasuk sheet bertipe sla-*.
  return true;
};

const tipeDariHeader = (hdr, fileName = '', sheetName = '') => {
  const ada = (re) => hdr.some((h) => re.test(h));
  const hint = `${fileName} ${sheetName}`.toLowerCase();
  const hintWo = /\bwo\b|work[ _-]?order|service[ _-]?request|\bsr\b/i.test(hint);
  const hintInc = /incident|\binc\b/i.test(hint);
  const hintSlaOla = /\b(sla|ola)\b/i.test(hint);

  if (ada(KOLOM_ID_PROBLEM)) return 'problem';

  const sla = ada(/^measurement ?status$/i);
  if (sla) {
    if (ada(/^work order id$/i) || (hintSlaOla && hintWo)) return 'sla-wo';
    if (ada(/^no\.? incident$/i) || (hintSlaOla && hintInc)) return 'sla-incident';
    return hintWo ? 'sla-wo' : 'sla-incident';
  }

  if (ada(/^no\.? incident$/i)) return 'incident';
  if (ada(/^work order id$/i)) return 'workorder';
  return null;
};

async function readWorkbook(file) {
  const zip = await JSZip.loadAsync(file.buf);
  const wbXml = await zip.file('xl/workbook.xml').async('string');
  const relsXml = await zip.file('xl/_rels/workbook.xml.rels').async('string');
  const rels = {};
  for (const m of relsXml.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = (m[0].match(/\bId="([^"]+)"/) || [])[1];
    const target = (m[0].match(/\bTarget="([^"]+)"/) || [])[1];
    if (id && target) rels[id] = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
  }
  const datasets = [];
  for (const m of wbXml.matchAll(/<sheet\b[^>]*>/g)) {
    const name = decodeXml((m[0].match(/\bname="([^"]*)"/) || [])[1] || '');
    const rid = (m[0].match(/\br:id="([^"]+)"/) || [])[1];
    if (!rels[rid]) continue;
    const raw = await readSheetRows(zip, rels[rid]);
    // Header: baris (dalam 15 baris pertama) yang dikenali tipeDariHeader
    const headerSst = new Map();
    raw.slice(0, 15).forEach((r) =>
      r.forEach((c) => {
        if (c && c.sst !== undefined) headerSst.set(c.sst, 'full');
      }),
    );
    const hs = await loadSharedStrings(zip, headerSst);
    const asText = (c) => (c && c.sst !== undefined ? hs.get(c.sst) : c);
    let hIdx = -1;
    let header = [];
    for (let r = 0; r < Math.min(15, raw.length); r++) {
      const cand = (raw[r] || []).map((c) => String(asText(c) ?? '').trim());
      if (tipeDariHeader(cand, file.name, name)) {
        hIdx = r;
        header = cand;
        break;
      }
    }
    if (hIdx < 0) continue;
    const tipe = tipeDariHeader(header, file.name, name);
    const body = raw.slice(hIdx + 1).filter((r) => r && r.some((c) => c !== undefined && c !== null && c !== ''));
    const need = new Map();
    body.forEach((r) =>
      r.forEach((c, ci) => {
        if (c && c.sst !== undefined) need.set(c.sst, isNoteCol(header[ci]) ? 'note' : 'full');
      }),
    );
    const sst = await loadSharedStrings(zip, need);
    const rows = body.map((r) => {
      const o = {};
      header.forEach((h, ci) => {
        if (!h) return;
        let v = r[ci];
        if (v && v.sst !== undefined) v = sst.get(v.sst);
        else if (isNoteCol(h)) v = ringkasNote(v);
        o[h] = v;
      });
      return o;
    });
    datasets.push({ tipe, rows, sumber: `sheet "${name}"` });
  }
  return datasets.map((d) => ({ ...d, file: file.name }));
}

// ----------------------------------------------------------------------------
// 3. Normalisasi record
// ----------------------------------------------------------------------------
const toDate = (v) => {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return new Date(Date.UTC(1899, 11, 30) + Math.round(v * 86400000));
  if (v.date) return new Date(Date.parse(v.date.replace(/Z$/, '') + 'Z'));
  const t = Date.parse(String(v));
  return Number.isNaN(t) ? null : new Date(t);
};
const str = (v) => (v === null || v === undefined ? '' : String(v)).trim();

function normalisasi(r, tipe) {
  const o = {};
  for (const [k, v] of Object.entries(r)) o[k.trim()] = v;
  for (const k of Object.keys(o)) if (/date/i.test(k)) o[k] = toDate(o[k]);
  for (const k of Object.keys(o)) if (typeof o[k] === 'string') o[k] = o[k].trim();
  const kolomId = Object.keys(o).find((k) =>
    tipe === 'problem' ? KOLOM_ID_PROBLEM.test(k) : /incident/.test(tipe) ? KOLOM_ID_INC.test(k) : KOLOM_ID_WO.test(k),
  );
  o._id = str(o[kolomId]);
  const sd =
    o['Submit Date'] ||
    Object.entries(o).find(([k, v]) => v instanceof Date && /submit|report|create|open|start/i.test(k))?.[1];
  o._y = Number(o.Year) || (sd ? sd.getUTCFullYear() : null);
  o._m = Number(o.Month) || (sd ? sd.getUTCMonth() + 1 : null);
  if (o['Detail Note']) {
    try {
      o._note = JSON.parse(o['Detail Note']);
    } catch (e) {
      o._note = null;
    }
  }
  delete o['Detail Note'];
  return o;
}

// Event SOC jumlahnya puluhan ribu; simpan kolom yang dipakai saja (hemat memori).
// (file SLA mungkin tanpa ProCat 2: cukup OpCat 3)
const isSoc = (r) =>
  (r['ProCat 2'] === undefined || /^security/i.test(str(r['ProCat 2']))) && /soc|mencurigakan/i.test(str(r['OpCat 3']));
const ringkasSoc = (o) => ({
  _soc: true,
  _id: o._id,
  _y: o._y,
  _m: o._m,
  _note: o._note,
  Status: o.Status,
  Priority: o.Priority,
  'OpCat 3': o['OpCat 3'],
  'ProCat 2': o['ProCat 2'],
  'Site Group': o['Site Group'],
  'SLM Status': o['SLM Status'],
});

const log = [];
const filesByMode = files.filter((f) => fileAllowedByMode(f.name));
if (!filesByMode.length)
  throw new Error(
    MODE_AKTIF === 'SLA'
      ? 'MODE=SLA: Tidak ditemukan file SLA_Incident/SLA_Work_Order pada input.'
      : MODE_AKTIF === 'OLA'
        ? 'MODE=OLA: Tidak ditemukan file non-SLA pada input.'
        : 'Tidak ada file yang cocok dengan mode parser.',
  );
const namedSla = {
  hasIncFile: filesByMode.some((f) => isNamedSlaIncident(f.name)),
  hasWoFile: filesByMode.some((f) => isNamedSlaWorkOrder(f.name)),
};
if (namedSla.hasIncFile || namedSla.hasWoFile) {
  log.push(
    `SLA mode nama file aktif: incident=${namedSla.hasIncFile ? 'SLA_Incident*' : 'fallback-header'}, workorder=${namedSla.hasWoFile ? 'SLA_Work_Order*' : 'fallback-header'}`,
  );
}
log.push(`MODE parser: ${MODE_AKTIF}; file dipakai: ${filesByMode.length}/${files.length}`);
const incMap = new Map();
const woMap = new Map();
const probMap = new Map();
const slaInc = []; // baris SLA (bisa lebih dari satu pengukuran per tiket)
const slaWo = [];
for (const f of filesByMode) {
  const ds = await readWorkbook(f);
  if (!ds.length) log.push(`${f.name}: tidak ada sheet yang dikenali`);
  const namedInc = isNamedSlaIncident(f.name);
  const namedWo = isNamedSlaWorkOrder(f.name);
  for (const d of ds) {
    if (!tipeAllowedByMode(d.tipe)) {
      log.push(`${f.name} [${d.sumber}] ${d.tipe}: dilewati (MODE=${MODE_AKTIF})`);
      continue;
    }
    let baru = 0;
    for (const r of d.rows) {
      let o = normalisasi(r, d.tipe);
      if (d.tipe === 'sla-incident' || d.tipe === 'sla-wo') {
        let targetSla = d.tipe;
        // Jika file SLA khusus tersedia, pakai klasifikasi dari nama file
        // agar SLA incident dan SLA work order terpisah tegas.
        if (namedSla.hasIncFile || namedSla.hasWoFile) {
          if (namedInc) targetSla = 'sla-incident';
          else if (namedWo) targetSla = 'sla-wo';
        }
        if (targetSla === 'sla-incident' && isSoc(o)) continue; // event SOC tidak dihitung
        (targetSla === 'sla-incident' ? slaInc : slaWo).push(o);
        baru++;
        continue;
      }
      const target = d.tipe === 'incident' ? incMap : d.tipe === 'workorder' ? woMap : probMap;
      if (!o._id || target.has(o._id)) continue;
      if (d.tipe === 'incident' && isSoc(o)) o = ringkasSoc(o);
      target.set(o._id, o);
      baru++;
    }
    log.push(`${f.name} [${d.sumber}] ${d.tipe}: ${d.rows.length} baris, ${baru} dipakai`);
  }
}
let incAll = [...incMap.values()];
let woAll = [...woMap.values()];
const probAll = [...probMap.values()];

// Fallback: bila file incident/workorder utama tidak ada,
// bentuk dataset incident/wo dari file SLA/OLA agar alur node berikutnya tetap konsisten.
if (!incAll.length && slaInc.length) {
  const fbInc = new Map();
  for (const r of slaInc) {
    if (!r._id || fbInc.has(r._id)) continue;
    fbInc.set(r._id, isSoc(r) ? ringkasSoc(r) : r);
  }
  incAll = [...fbInc.values()];
  log.push(`fallback incident dari SLA/OLA: ${incAll.length} tiket unik dari ${slaInc.length} baris sla-incident`);
}
if (!woAll.length && slaWo.length) {
  const fbWo = new Map();
  for (const r of slaWo) {
    if (!r._id || fbWo.has(r._id)) continue;
    fbWo.set(r._id, r);
  }
  woAll = [...fbWo.values()];
  log.push(`fallback workorder dari SLA/OLA: ${woAll.length} tiket unik dari ${slaWo.length} baris sla-wo`);
}

if (!incAll.length && !woAll.length)
  throw new Error('Tidak ditemukan data incident maupun work order. Log: ' + log.join(' | '));

// ----------------------------------------------------------------------------
// 4. Periode laporan
//    - jadwal : bulan SEBELUM tanggal trigger (WIB). Trigger 1 Des 2026 -> Nov 2026.
//    - form   : isian "Periode (YYYY-MM)", atau bulan terbaru di data bila kosong.
//    - manual : bulan terbaru di data.
// ----------------------------------------------------------------------------
let PY;
let PM;
const mPer = periodeInput.match(/^(\d{4})-(\d{1,2})$/);
if (dariJadwal) {
  const wib = new Date(Date.now() + 7 * 3600 * 1000); // geser ke WIB, baca dengan getUTC*
  const k = wib.getUTCFullYear() * 12 + wib.getUTCMonth() - 1; // bulan lalu
  PY = Math.floor(k / 12);
  PM = (k % 12) + 1;
} else if (mPer) {
  PY = +mPer[1];
  PM = +mPer[2];
} else {
  const keys = [...incAll, ...woAll].filter((r) => r._y && r._m).map((r) => r._y * 12 + r._m - 1);
  const mx = Math.max(...keys);
  PY = Math.floor(mx / 12);
  PM = (mx % 12) + 1;
}

// Excel kumulatif terus bertambah: simpan hanya baris yang dipakai laporan, yaitu
// Januari s.d. bulan laporan (grafik tren) + 2 bulan sebelumnya (tabel 3 bulan,
// bisa menyeberang ke tahun lalu). Data sesudah bulan laporan diabaikan.
const kLapor = PY * 12 + PM - 1;
const kAwal = Math.min(PY * 12, kLapor - 2);
const dipakai = (r) => {
  const k = r._y * 12 + r._m - 1;
  return r._y && r._m && k >= kAwal && k <= kLapor;
};
const incPakai = incAll.filter(dipakai);
const woPakai = woAll.filter(dipakai);
// Baris SLA tanpa info bulan dianggap milik bulan laporan
const slaPakai = (rows) => rows.map((r) => (r._y && r._m ? r : { ...r, _y: PY, _m: PM })).filter(dipakai);
// Problem: bila ada tanggal, ambil bulan laporan; bila tidak, pakai semua baris file
const probPakai = probAll.filter((r) => !(r._y && r._m) || (r._y === PY && r._m === PM));
const jmlBulanIni = [...incPakai, ...woPakai].filter((r) => r._y === PY && r._m === PM).length;
log.push(
  `Periode ${PY}-${String(PM).padStart(2, '0')} (${sumber}): ${jmlBulanIni} tiket pada bulan laporan, ${incPakai.length + woPakai.length} dari ${incAll.length + woAll.length} baris dipakai`,
);
if (dariJadwal && !jmlBulanIni) {
  throw new Error(
    `Tidak ada tiket untuk periode ${PY}-${String(PM).padStart(2, '0')} di folder input. Pastikan export BMC terbaru sudah disimpan di local-files/laporan-ti/input/. Log: ${log.join(' | ')}`,
  );
}

// ----------------------------------------------------------------------------
// 5. Output
// ----------------------------------------------------------------------------
const keJson = (r) => {
  const o = {};
  for (const [k, v] of Object.entries(r)) o[k] = v instanceof Date ? v.toISOString() : v;
  return o;
};
return [
  {
    json: {
      config: CONFIG,
      meta: {
        PY,
        PM,
        sumber,
        log,
        manual,
        parserMode: MODE_AKTIF,
        slaSourceMode: {
          incident: namedSla.hasIncFile ? 'file-name:SLA_Incident*' : 'header-detection',
          workorder: namedSla.hasWoFile ? 'file-name:SLA_Work_Order*' : 'header-detection',
        },
      },
      incOps: incPakai.filter((r) => !r._soc).map(keJson),
      soc: incPakai.filter((r) => r._soc).map(keJson),
      wo: woPakai.map(keJson),
      slaInc: slaPakai(slaInc).map(keJson),
      slaWo: slaPakai(slaWo).map(keJson),
      problem: probPakai.map(keJson),
    },
  },
];
