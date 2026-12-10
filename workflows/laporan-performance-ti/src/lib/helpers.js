// =============================================================================
// HELPER BERSAMA untuk node Bab 1–5.
// File ini DISISIPKAN otomatis oleh build.js di bagian atas setiap node Bab.
// Ubah di src/lib/helpers.js lalu jalankan `node build.js`, jangan di editor n8n.
//
// Isi:
//   1. Data dari node "Gabung SLA OLA" + periode laporan
//   2. Fungsi hitung (SLA, countBy, top 3 bulan, filter kategori)
//   3. Format angka (gaya Indonesia)
//   4. Pembuat BLOK laporan (h1, para, table, chart, ...). Blok dirender
//      menjadi Word oleh node "Rakit Word".
// =============================================================================

// ---- 1. Data & periode -------------------------------------------------------
const D = $('Gabung SLA OLA').first().json;
const CONFIG = D.config;
const { PY, PM } = D.meta;

const BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const str = (v) => (v === null || v === undefined ? '' : String(v)).trim();
const keDate = (v) => (v ? new Date(v) : null);
// Tanggal dikirim antar-node sebagai teks ISO; ubah kembali ke Date.
const pulihkanTanggal = (rows) =>
  rows.map((r) => {
    const o = { ...r };
    for (const k of Object.keys(o)) if (/date/i.test(k)) o[k] = keDate(o[k]);
    return o;
  });
const incOps = pulihkanTanggal(D.incOps); // incident operasional (tanpa event SOC)
const socAll = D.soc; // event SOC
const woAll = pulihkanTanggal(D.wo); // work order / service request

const geser = (y, m, d) => {
  const k = y * 12 + (m - 1) + d;
  return { y: Math.floor(k / 12), m: (k % 12) + 1 };
};
const PREV = geser(PY, PM, -1);
const periode = `${BULAN[PM - 1]} ${PY}`;
const bulanIni = BULAN[PM - 1];
const bulanLalu = BULAN[PREV.m - 1];
const tigaBulan = [-2, -1, 0].map((d) => geser(PY, PM, d));
const bulanTren = Array.from({ length: PM }, (_, i) => ({ y: PY, m: i + 1 }));
const rentang = `${BULAN[tigaBulan[0].m - 1]} – ${BULAN[PM - 1]} ${PY}`;
const MONTH_PERIODS = (p) => BULAN[p.m - 1];
const inMonth = (r, p) => r._y === p.y && r._m === p.m;

const incM = incOps.filter((r) => inMonth(r, { y: PY, m: PM }));
const woM = woAll.filter((r) => inMonth(r, { y: PY, m: PM }));
const socM = socAll.filter((r) => inMonth(r, { y: PY, m: PM }));

// ---- 2. Fungsi hitung --------------------------------------------------------
const durasiMenit = (a, b) => (a && b ? Math.max(0, Math.round((b - a) / 60000)) : null);
const re = (pola) => new RegExp(pola, 'i');
const normKey = (s) =>
  str(s)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

// Status SLA satu baris: 'met' | 'missed'. Kolom sesuai CONFIG.kolomStatusSla
// (hanya MeasurementStatus). Jika kosong/tidak ada -> Met.
const statusSla = (r) => {
  const k = CONFIG.kolomStatusSla.find((c) => Object.prototype.hasOwnProperty.call(r, c));
  const v = k ? str(r[k]) : '';
  if (!v) return 'met';
  return re(CONFIG.polaMissed).test(v) ? 'missed' : 'met';
};
const slaOf = (rows) => {
  let met = 0;
  let miss = 0;
  rows.forEach((r) => {
    const s = statusSla(r);
    if (s === 'missed') miss++;
    else met++;
  });
  return met + miss ? { pct: (met / (met + miss)) * 100, met, miss } : null;
};

// Sumber SLA (2.1, 2.2, 2.4, 2.5, 2.6): file SLA incident/WO wajib ada.
// Baris SLA dilengkapi dari tiket berdasar ID, lalu didedup per ID dengan aturan:
// - jika ada Met dan Missed pada ID sama -> simpan Met TERAKHIR
// - jika tidak ada Met -> simpan Missed TERAKHIR
// - jika status kosong -> Met
const socIds = new Set(socAll.map((r) => r._id));
const lengkapi = (slaRows, tiket) => {
  const map = new Map(tiket.map((t) => [t._id, t]));
  return pulihkanTanggal(slaRows)
    .filter((r) => !socIds.has(r._id))
    .map((r) => {
      const t = map.get(r._id);
      if (!t) return r;
      const o = { ...t, ...r };
      for (const [k, v] of Object.entries(t)) if (o[k] === null || o[k] === undefined || o[k] === '') o[k] = v;
      return o;
    });
};
const dedupSlaById = (rows) => {
  const byId = new Map();
  rows.forEach((r) => {
    const id = str(r._id);
    if (!id) return;
    const s = statusSla(r);
    const cur = byId.get(id);
    if (!cur) {
      byId.set(id, { met: null, missed: null });
    }
    const rec = byId.get(id);
    if (s === 'met') rec.met = r;
    else rec.missed = r;
  });
  return [...byId.values()].map((x) => x.met || x.missed).filter(Boolean);
};
const slaSrcInc = dedupSlaById(lengkapi(D.slaInc || [], incOps));
const slaSrcWo = dedupSlaById(lengkapi(D.slaWo || [], woAll));
const modeSla = D?.meta?.slaSourceMode || {};
const sumberSla = {
  inc: `file SLA incident (MeasurementStatus) [mode: ${modeSla.incident || 'header-detection'}], dedup per tiket: pakai Met terakhir, jika tidak ada Met maka Missed terakhir`,
  wo: `file SLA work order (MeasurementStatus) [mode: ${modeSla.workorder || 'header-detection'}], dedup per tiket: pakai Met terakhir, jika tidak ada Met maka Missed terakhir`,
};

// Tier OLA (2.2 / 2.5): grup = kolom pertama yang terisi di CONFIG.kolomGrup
const grupOf = (r) => str(r[CONFIG.kolomGrup.find((c) => str(r[c]))]);
const tierOf = (r) => {
  const g = grupOf(r);
  if (!g) return null;
  if (re(CONFIG.tier.tier1).test(g)) return 'tier1';
  if (re(CONFIG.tier.daerah).test(g)) return 'daerah';
  if (re(CONFIG.tier.tier3).test(g)) return 'tier3';
  return 'kp';
};
// SLA per unit (grup) untuk daftar tier tertentu
const olaPerUnit = (rows, tiers) => {
  const pilih = rows.filter((r) => tiers.includes(tierOf(r)));
  return countBy(pilih, grupOf)
    .map((g) => ({ unit: g.label, sla: slaOf(pilih.filter((r) => normKey(grupOf(r)) === g.key)) }))
    .sort((a, b) => a.unit.localeCompare(b.unit));
};

// Hitung per label; varian penulisan (mis. "SD-WAN" vs "SDWAN") digabung.
function countBy(rows, getter) {
  const m = new Map();
  rows.forEach((r) => {
    const label = str(getter(r));
    if (!label || label === '-') return;
    const k = normKey(label);
    if (!m.has(k)) m.set(k, { count: 0, labels: {} });
    const e = m.get(k);
    e.count++;
    e.labels[label] = (e.labels[label] || 0) + 1;
  });
  return [...m.entries()]
    .map(([key, e]) => ({ key, label: Object.entries(e.labels).sort((a, b) => b[1] - a[1])[0][0], count: e.count }))
    .sort((a, b) => b.count - a.count);
}
const countIn = (rows, getter, key) => rows.filter((r) => normKey(getter(r)) === key).length;

// Top-N bulan berjalan beserta nilainya di 3 bulan terakhir
function tigaBulanTop(rowsAll, filterFn, getter, n = 5) {
  const cur = rowsAll.filter((r) => inMonth(r, { y: PY, m: PM }) && filterFn(r));
  const top = countBy(cur, getter).slice(0, n);
  return {
    kategori: tigaBulan.map((p) => BULAN[p.m - 1]),
    // Bulan tanpa data sama sekali -> null (bukan 0) agar tidak menyesatkan
    rows: top.map((t) => ({
      label: t.label,
      values: tigaBulan.map((p) =>
        rowsAll.some((r) => inMonth(r, p))
          ? countIn(
              rowsAll.filter((r) => inMonth(r, p) && filterFn(r)),
              getter,
              t.key,
            )
          : null,
      ),
    })),
    totalBulanIni: cur.length,
  };
}

// Filter kategori incident
const isNetwork = (r) => /network/i.test(str(r['OpCat 1']));
const isApp = (r) => /^gangguan aplikasi/i.test(str(r['OpCat 1'])) && !/sap/i.test(str(r['OpCat 1']));
const isPusdalyan = (r) => /pusdalyan/i.test(str(r['OpCat 1']));
const isEndUser = (r) =>
  /perangkat/i.test(str(r['OpCat 1'])) &&
  /kantor pusat/i.test(str(r['Site Group'])) &&
  !/locotrack|pids|cctv/i.test(str(r['OpCat 3']));
const isLocotrack = (r) => /locotrack|gps/i.test(str(r['OpCat 3']));

// Angka ringkasan yang dipakai beberapa bab
const bulanIniOf = (rows) => rows.filter((r) => inMonth(r, { y: PY, m: PM }));
const slaIncM = bulanIniOf(slaSrcInc);
const slaWoM = bulanIniOf(slaSrcWo);
const S = {
  slaSR: slaOf(slaWoM),
  slaINC: slaOf(slaIncM),
  slaSRPrev: slaOf(slaSrcWo.filter((r) => inMonth(r, PREV))),
  slaINCPrev: slaOf(slaSrcInc.filter((r) => inMonth(r, PREV))),
  jmlSR: woM.length,
  jmlINC: incM.length,
};
// OLA per tier bulan berjalan: { tier1|kp|daerah|tier3: { sr, inc } }
const OLA = Object.fromEntries(
  ['tier1', 'kp', 'daerah', 'tier3'].map((t) => [
    t,
    {
      sr: slaOf(slaWoM.filter((r) => tierOf(r) === t)),
      inc: slaOf(slaIncM.filter((r) => tierOf(r) === t)),
    },
  ]),
);
const catINC = countBy(incM, (r) => r['OpCat 1']);
const catSR = countBy(woM, (r) => r['OpCat 1']);
const pending = {
  sr: woM.filter((r) => /pending/i.test(str(r.Status))).length,
  inc: incM.filter((r) => /pending/i.test(str(r.Status))).length,
};
const slaPerKategori = (rows) =>
  countBy(rows, (r) => r['OpCat 1'])
    .map((c) => ({ label: c.label, sla: slaOf(rows.filter((r) => normKey(r['OpCat 1']) === c.key)) }))
    .sort((a, b) => a.label.localeCompare(b.label));
const slaKatSR = slaPerKategori(slaWoM);
const slaKatINC = slaPerKategori(slaIncM);
const socClosed = socM.filter((r) => /closed|resolved|completed/i.test(str(r.Status))).length;

// 3.1.1 SLA Jaringan: durasi = close − open gangguan (menit);
// SLA layanan = (1 − durasi / menitSebulan) × 100; availability = rata-rata SLA layanan.
const waktuSelesai = (r) => r['Resolved Date'] || r['Closed Date'] || null;
const teksTiket = (r) => [r.Summary, r['OpCat 3'], r.Penyebab].map(str).join(' | ');
const layananDari = (r) => CONFIG.layananJaringan.find((l) => l.kataKunci.every((k) => re(k).test(teksTiket(r))));
const insidenJaringan = incM
  .filter(isNetwork)
  .map((r) => ({ r, layanan: layananDari(r), durasi: durasiMenit(r['Submit Date'], waktuSelesai(r)) }))
  .filter((x) => x.layanan);
const slaLayanan = CONFIG.layananJaringan.map((l) => {
  const ins = insidenJaringan.filter((x) => x.layanan === l);
  const durasi = ins.reduce((a, x) => a + (x.durasi || 0), 0);
  return { ...l, insiden: ins.length, durasi, sla: Math.max(0, 1 - durasi / CONFIG.menitSebulan) * 100 };
});
const rata = (arr) => (arr.length ? arr.reduce((a, x) => a + x.sla, 0) / arr.length : null);
// Tanpa data incident bulan ini SLA jaringan tidak dihitung (bukan otomatis 100%).
const SLA_JARINGAN = incM.length
  ? {
      jaringan: rata(slaLayanan),
      intranet: rata(slaLayanan.filter((l) => l.kelompok === 'Intranet')),
      internet: rata(slaLayanan.filter((l) => l.kelompok === 'Internet')),
    }
  : { jaringan: null, intranet: null, internet: null };

// 3.1.2.2 SLA End Point Security = Total Aset Sentinel / Total Aset BMC × 100%
const MANUAL = D.meta.manual || {};
const slaEndPoint =
  MANUAL.asetSentinel !== null && MANUAL.asetSentinel !== undefined && MANUAL.asetBmc
    ? Math.min(100, (MANUAL.asetSentinel / MANUAL.asetBmc) * 100)
    : null;

// 2.7 Problem (gabungan file Closed & Open): kolom dicari dari nama header
const PROB = D.problem || [];
const kolomProb = (pola) => (PROB.length ? Object.keys(PROB[0]).find((k) => re(pola).test(k)) : undefined);
const KOLOM_PROB = { status: kolomProb('^status$'), area: kolomProb('area'), rca: kolomProb('rca|root ?cause') };
const probSelesai = (r) => /closed|completed|resolved|cancel/i.test(str(r[KOLOM_PROB.status]));

// ---- 3. Format angka ---------------------------------------------------------
const fmtNum = (n) => (n === null || n === undefined || Number.isNaN(n) ? '-' : Math.round(n).toLocaleString('id-ID'));
const fmtPct = (n, d = 2) =>
  n === null || n === undefined || Number.isNaN(n)
    ? '-'
    : n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
const fmtDec = (n, d = 2) =>
  n === null || n === undefined
    ? '-'
    : n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const pctOf = (a, b) => (b ? (a / b) * 100 : null);
const fmtTgl = (d) =>
  d
    ? `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
    : '-';
const potong = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const socSlaPct = socM.length ? pctOf(socClosed, socM.length) : null;

// ---- 4. Pembuat blok laporan -------------------------------------------------
// Setiap fungsi menambahkan satu blok ke BLOK. Penomoran judul (1, 1.1, 1.1.1)
// dibuat otomatis oleh node "Rakit Word" sesuai urutan bab.
const BLOK = [];
const h1 = (text) => BLOK.push({ t: 'h1', text });
const h2 = (text) => BLOK.push({ t: 'h2', text });
const h3 = (text) => BLOK.push({ t: 'h3', text });
const para = (text) => BLOK.push({ t: 'p', text }); // mendukung **tebal**
const bullet = (text, level = 0) => BLOK.push({ t: 'bullet', text, level });
const numbered = (text) => BLOK.push({ t: 'num', text }); // daftar bernomor 1. 2. 3.
const newList = () => BLOK.push({ t: 'numReset' }); // mulai daftar bernomor baru
const keterangan = (text = 'Keterangan:') => BLOK.push({ t: 'label', text });
const kosong = (text = CONFIG.kosong) => BLOK.push({ t: 'kosong', text }); // teks abu-abu "Data belum tersedia."
const pageBreak = () => BLOK.push({ t: 'pageBreak' });
const sumberData = (text) => BLOK.push({ t: 'kosong', text: `Sumber data: ${text}` });
const table = (headers, rows, opts = {}) => BLOK.push({ t: 'table', headers, rows, opts });
const tableKosong = (headers, labels, opts = {}) =>
  table(
    headers,
    (labels.length ? labels : ['', '', '']).map((l) => [l, ...headers.slice(1).map(() => '')]),
    opts,
  );
const placeholderChart = (title) => BLOK.push({ t: 'placeholder', title });

// Grafik: fungsi chart* hanya membuat spesifikasi; gambarnya dibuat di "Rakit Word".
const chartPie = (title, slices, opts = {}) => ({ kind: 'pie', title, slices, opts });
const chartBar = (title, kategori, series, opts = {}) => ({ kind: 'bar', title, kategori, series, opts });
const chartLine = (title, kategori, series, opts = {}) => ({ kind: 'line', title, kategori, series, opts });
const image = (spec, maxW = 600) => BLOK.push({ t: 'chart', spec, maxW });
const pieSideBySide = (c1, c2) => BLOK.push({ t: 'pies', items: [c1, c2] });

// Akhir setiap node Bab: return selesai(nomorBab, 'Judul');
const selesai = (bab, judul) => [{ json: { bab, judul, blok: BLOK } }];
// ============================ AKHIR HELPER ===================================
