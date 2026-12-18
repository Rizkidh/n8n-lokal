// HELPER BERSAMA (src/lib/helpers.js, disisipkan build.js ke setiap node Bab): data, rumus, format dan blok laporan.

// ---- 1. Data dan periode ----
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

// Nilai apa pun ke teks tanpa spasi di tepi
const str = (v) => (v === null || v === undefined ? '' : String(v)).trim();
// Teks ISO ke Date
const keDate = (v) => (v ? new Date(v) : null);
// Mengubah kembali kolom tanggal (teks ISO) menjadi Date
const pulihkanTanggal = (rows) =>
  rows.map((r) => {
    const o = { ...r };
    for (const k of Object.keys(o)) if (/date/i.test(k)) o[k] = keDate(o[k]);
    return o;
  });
const incOps = pulihkanTanggal(D.incOps);
const socAll = D.soc;
const woAll = pulihkanTanggal(D.wo);

// Bulan { y, m } digeser d bulan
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
// Nama bulan dari { y, m }
const MONTH_PERIODS = (p) => BULAN[p.m - 1];
// true bila baris r berada di bulan p
const inMonth = (r, p) => r._y === p.y && r._m === p.m;

const incM = incOps.filter((r) => inMonth(r, { y: PY, m: PM }));
const woM = woAll.filter((r) => inMonth(r, { y: PY, m: PM }));
const socM = socAll.filter((r) => inMonth(r, { y: PY, m: PM }));

// ---- 2. Rumus ----

// Selisih dua tanggal dalam menit
const durasiMenit = (a, b) => (a && b ? Math.max(0, Math.round((b - a) / 60000)) : null);
// Teks pola ke RegExp tidak peka huruf besar/kecil
const re = (pola) => new RegExp(pola, 'i');
// Kunci pembanding: huruf kecil tanpa tanda baca ("SD-WAN" = "sdwan")
const normKey = (s) =>
  str(s)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

// Status SLA satu baris: 'met' | 'missed' | 'lain' (Detached/kosong)
const statusSla = (r) => {
  const k = CONFIG.kolomStatusSla.find((c) => Object.prototype.hasOwnProperty.call(r, c));
  const v = k ? str(r[k]) : '';
  if (!v) return 'lain';
  if (re(CONFIG.polaMissed).test(v)) return 'missed';
  if (/^met$/i.test(v)) return 'met';
  return 'lain';
};
// %SLA = Met / (Met + Missed); 'lain' hanya masuk total tiket
const slaOf = (rows) => {
  let met = 0;
  let miss = 0;
  let lain = 0;
  rows.forEach((r) => {
    const s = statusSla(r);
    if (s === 'missed') miss++;
    else if (s === 'met') met++;
    else lain++;
  });
  const total = met + miss + lain;
  return total ? { pct: met + miss ? (met / (met + miss)) * 100 : null, met, miss, lain, total } : null;
};

const socIds = new Set(socAll.map((r) => r._id));
// Baris SLA (tanpa event SOC) dilengkapi kolom tiket dengan ID sama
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
// Satu baris per ID: Met terakhir, jika tidak ada Missed terakhir, jika tidak ada baris terakhir
const dedupSlaById = (rows) => {
  const byId = new Map();
  rows.forEach((r) => {
    const id = str(r._id);
    if (!id) return;
    const s = statusSla(r);
    const cur = byId.get(id);
    if (!cur) {
      byId.set(id, { met: null, missed: null, lain: null });
    }
    const rec = byId.get(id);
    if (s === 'met') rec.met = r;
    else if (s === 'missed') rec.missed = r;
    else rec.lain = r;
  });
  return [...byId.values()].map((x) => x.met || x.missed || x.lain).filter(Boolean);
};
const slaSrcInc = dedupSlaById(lengkapi(D.slaInc || [], incOps));
const slaSrcWo = dedupSlaById(lengkapi(D.slaWo || [], woAll));
const modeSla = D?.meta?.slaSourceMode || {};
const sumberSla = {
  inc: `file SLA incident (MeasurementStatus) [mode: ${modeSla.incident || 'header-detection'}], dedup per tiket: pakai Met terakhir, jika tidak ada Met maka Missed terakhir; Detached/kosong tidak dihitung dalam % SLA tetapi tetap masuk total tiket`,
  wo: `file SLA work order (MeasurementStatus) [mode: ${modeSla.workorder || 'header-detection'}], dedup per tiket: pakai Met terakhir, jika tidak ada Met maka Missed terakhir; Detached/kosong tidak dihitung dalam % SLA tetapi tetap masuk total tiket`,
};

// OLA 2.2 / 2.5 dari file OLA_Incident / OLA_Work_Order
const olaIncFile = pulihkanTanggal(D.olaInc || []);
const olaWoFile = pulihkanTanggal(D.olaWo || []);
// Status OLA satu baris: 'met' | 'missed' | null
const statusOlaFile = (r) => {
  const k = CONFIG.kolomStatusSla.find((c) => Object.prototype.hasOwnProperty.call(r, c));
  const v = k ? str(r[k]) : '';
  if (/^met$/i.test(v)) return 'met';
  if (v && re(CONFIG.polaMissed).test(v)) return 'missed';
  return null;
};
// Kunci dedup OLA: kolom Duplicate Check (ID + SVTTitle)
const kunciDuplicateCheck = (r) => str(r['Duplicate Check']) || `${str(r._id)} ${str(r.SVTTitle)}`.trim();
// %OLA = Met / (Met + Missed) setelah dedup per Duplicate Check (Met menang atas Missed)
const olaDuplicateCheckOf = (rows) => {
  const byKey = new Map();
  rows.forEach((r) => {
    const s = statusOlaFile(r);
    const k = kunciDuplicateCheck(r);
    if (!s || !k) return;
    if (byKey.get(k) !== 'met') byKey.set(k, s);
  });
  let met = 0;
  let miss = 0;
  byKey.forEach((s) => (s === 'met' ? met++ : miss++));
  return met + miss ? { pct: (met / (met + miss)) * 100, met, miss } : null;
};
// Nilai kolom Group Tier dan OLA Group
const groupTierFile = (r) => str(r['Group Tier'] || r.group_tier || r['Group_Tier'] || r['group tier']);
const olaGroupFile = (r) => str(r['OLA Group'] || r['Assigned Group']);
// Baris bulan laporan yang cocok dengan opsi { tier, goal, grupHanya?, grupKecuali? }
const olaFileRows = (rows, { tier, goal, grupHanya, grupKecuali }) =>
  rows.filter(
    (r) =>
      inMonth(r, { y: PY, m: PM }) &&
      re(tier).test(groupTierFile(r)) &&
      re(goal).test(str(r.GoalCategoryChar)) &&
      (!grupHanya || re(grupHanya).test(olaGroupFile(r))) &&
      !(grupKecuali && re(grupKecuali).test(olaGroupFile(r))),
  );
// %OLA untuk opsi filter
const olaFileOf = (rows, opsi) => olaDuplicateCheckOf(olaFileRows(rows, opsi));
// %OLA per OLA Group: [{ unit, sla }]
const olaFilePerUnit = (rows, opsi) => {
  const pilih = olaFileRows(rows, opsi);
  return [...new Set(pilih.map(olaGroupFile).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
    .map((unit) => ({ unit, sla: olaDuplicateCheckOf(pilih.filter((r) => olaGroupFile(r) === unit)) }));
};
// Pola filter OLA dari CONFIG
const OLA_FILE = {
  tier1: CONFIG.olaTier1 || '^tier ?1$',
  tier2: CONFIG.olaTier2 || '^tier ?2$',
  tier3: CONFIG.olaTier3 || '^tier ?3$',
  tier23: CONFIG.olaTier23 || '^tier ?[23]$',
  goalResponse: CONFIG.olaGoalResponse || { inc: '^incident response time$', wo: '^work order response( time)?$' },
  goalResolution: CONFIG.olaGoalResolution || {
    inc: '^incident resolution time$',
    wo: '^work order resolution( time)?$',
  },
  bukanItOperation: CONFIG.olaBukanItOperation || 'daop|divre|balai ?yasa|lrt|service ?desk|it development',
  daerah: CONFIG.olaDaerah || 'daop|divre|balai ?yasa|lrt',
};

// Jumlah baris per label, urut terbanyak: [{ key, label, count }]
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
// Jumlah baris dengan kunci label tertentu
const countIn = (rows, getter, key) => rows.filter((r) => normKey(getter(r)) === key).length;

// Top-N label bulan laporan beserta jumlahnya di 3 bulan terakhir
function tigaBulanTop(rowsAll, filterFn, getter, n = 5) {
  const cur = rowsAll.filter((r) => inMonth(r, { y: PY, m: PM }) && filterFn(r));
  const top = countBy(cur, getter).slice(0, n);
  return {
    kategori: tigaBulan.map((p) => BULAN[p.m - 1]),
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

// Baris bulan laporan
const bulanIniOf = (rows) => rows.filter((r) => inMonth(r, { y: PY, m: PM }));
const slaIncM = bulanIniOf(slaSrcInc);
const slaWoM = bulanIniOf(slaSrcWo);
// Angka ringkasan yang dipakai beberapa bab
const S = {
  slaSR: slaOf(slaWoM),
  slaINC: slaOf(slaIncM),
  slaSRPrev: slaOf(slaSrcWo.filter((r) => inMonth(r, PREV))),
  slaINCPrev: slaOf(slaSrcInc.filter((r) => inMonth(r, PREV))),
  jmlSR: woM.length,
  jmlINC: incM.length,
};
const catINC = countBy(incM, (r) => r['OpCat 1']);
const catSR = countBy(woM, (r) => r['OpCat 1']);
const pending = {
  sr: woM.filter((r) => /pending/i.test(str(r.Status))).length,
  inc: incM.filter((r) => /pending/i.test(str(r.Status))).length,
};
// %SLA per OpCat 1, urut nama kategori
const slaPerKategori = (rows) =>
  countBy(rows, (r) => r['OpCat 1'])
    .map((c) => ({ label: c.label, sla: slaOf(rows.filter((r) => normKey(r['OpCat 1']) === c.key)) }))
    .sort((a, b) => a.label.localeCompare(b.label));
const slaKatSR = slaPerKategori(slaWoM);
const slaKatINC = slaPerKategori(slaIncM);
const socClosed = socM.filter((r) => /closed|resolved|completed/i.test(str(r.Status))).length;

// SLA Jaringan 3.1.1: waktu selesai, teks tiket dan layanan jaringan sebuah tiket
const waktuSelesai = (r) => r['Resolved Date'] || r['Closed Date'] || null;
const teksTiket = (r) => [r.Summary, r['OpCat 3'], r.Penyebab].map(str).join(' | ');
const layananDari = (r) => CONFIG.layananJaringan.find((l) => l.kataKunci.every((k) => re(k).test(teksTiket(r))));
const insidenJaringan = incM
  .filter(isNetwork)
  .map((r) => ({ r, layanan: layananDari(r), durasi: durasiMenit(r['Submit Date'], waktuSelesai(r)) }))
  .filter((x) => x.layanan);
// SLA per layanan = (1 - durasi gangguan / menit sebulan) x 100
const slaLayanan = CONFIG.layananJaringan.map((l) => {
  const ins = insidenJaringan.filter((x) => x.layanan === l);
  const durasi = ins.reduce((a, x) => a + (x.durasi || 0), 0);
  return { ...l, insiden: ins.length, durasi, sla: Math.max(0, 1 - durasi / CONFIG.menitSebulan) * 100 };
});
// Rata-rata nilai sla
const rata = (arr) => (arr.length ? arr.reduce((a, x) => a + x.sla, 0) / arr.length : null);
const SLA_JARINGAN = incM.length
  ? {
      jaringan: rata(slaLayanan),
      intranet: rata(slaLayanan.filter((l) => l.kelompok === 'Intranet')),
      internet: rata(slaLayanan.filter((l) => l.kelompok === 'Internet')),
    }
  : { jaringan: null, intranet: null, internet: null };

// SLA End Point Security 3.1.2.2 = aset Sentinel / aset BMC x 100%
const MANUAL = D.meta.manual || {};
const slaEndPoint =
  MANUAL.asetSentinel !== null && MANUAL.asetSentinel !== undefined && MANUAL.asetBmc
    ? Math.min(100, (MANUAL.asetSentinel / MANUAL.asetBmc) * 100)
    : null;

// Problem 2.7
const PROB = D.problem || [];
// Nama kolom problem pertama yang cocok dengan pola
const kolomProb = (pola) => (PROB.length ? Object.keys(PROB[0]).find((k) => re(pola).test(k)) : undefined);
const KOLOM_PROB = {
  status: kolomProb('^status$'),
  area: kolomProb('^aplikasi$') || kolomProb('area'),
  rca: kolomProb('^aplikasi$') || kolomProb('rca|root ?cause'),
  pbi: kolomProb('^problem2$'),
};
// Problem yang punya no. PBI (Count of Problem2)
const PROB_PBI = KOLOM_PROB.pbi ? PROB.filter((r) => str(r[KOLOM_PROB.pbi])) : PROB;
// true untuk problem yang sudah selesai
const probSelesai = (r) => /closed|completed|resolved|cancel/i.test(str(r[KOLOM_PROB.status]));

// Survey 2.8
const SURVEY = D.survey || [];
// Nilai survey 1-5 atau null
const nilaiSurvey = (r) => {
  const n = Number(str(r['Survey Value']));
  return n >= 1 && n <= 5 ? Math.round(n) : null;
};
// Jumlah per nilai dan % Memuaskan = (nilai 4 + 5) / total
const surveyOf = (rows) => {
  const perNilai = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  rows.forEach((r) => {
    const n = nilaiSurvey(r);
    if (n) perNilai[n]++;
  });
  const total = Object.values(perNilai).reduce((a, b) => a + b, 0);
  const memuaskan = perNilai[4] + perNilai[5];
  return { perNilai, total, memuaskan, pct: pctOf(memuaskan, total) };
};
// surveyOf per Category 1, urut nama kategori
const surveyPerKategori = (rows) =>
  [...new Set(rows.map((r) => str(r['Category 1'])).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
    .map((kategori) => ({ kategori, ...surveyOf(rows.filter((r) => str(r['Category 1']) === kategori)) }));
const surveyWo = SURVEY.filter((r) => /work ?order/i.test(str(r.Type)));
const surveyInc = SURVEY.filter((r) => /incident/i.test(str(r.Type)));

// ---- 3. Format angka (gaya Indonesia) ----

// Bilangan bulat: 1.234
const fmtNum = (n) => (n === null || n === undefined || Number.isNaN(n) ? '-' : Math.round(n).toLocaleString('id-ID'));
// Persen: 96,55%
const fmtPct = (n, d = 2) =>
  n === null || n === undefined || Number.isNaN(n)
    ? '-'
    : n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
// Desimal: 96,55
const fmtDec = (n, d = 2) =>
  n === null || n === undefined
    ? '-'
    : n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
// a / b x 100, null bila b = 0
const pctOf = (a, b) => (b ? (a / b) * 100 : null);
// Tanggal: dd/mm/yyyy hh:mm
const fmtTgl = (d) =>
  d
    ? `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
    : '-';
// Teks dipotong ke n karakter
const potong = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const socSlaPct = socM.length ? pctOf(socClosed, socM.length) : null;

// ---- 4. Blok laporan (dirender menjadi Word oleh node "Rakit Word") ----
const BLOK = [];
const h1 = (text) => BLOK.push({ t: 'h1', text });
const h2 = (text) => BLOK.push({ t: 'h2', text });
const h3 = (text) => BLOK.push({ t: 'h3', text });
const para = (text) => BLOK.push({ t: 'p', text });
const bullet = (text, level = 0) => BLOK.push({ t: 'bullet', text, level });
const numbered = (text) => BLOK.push({ t: 'num', text });
const newList = () => BLOK.push({ t: 'numReset' });
const keterangan = (text = 'Keterangan:') => BLOK.push({ t: 'label', text });
const kosong = (text = CONFIG.kosong) => BLOK.push({ t: 'kosong', text });
const pageBreak = () => BLOK.push({ t: 'pageBreak' });
const sumberData = (text) => BLOK.push({ t: 'kosong', text: `Sumber data: ${text}` });
const table = (headers, rows, opts = {}) => BLOK.push({ t: 'table', headers, rows, opts });
// Tabel dengan kolom pertama berisi label dan kolom lain kosong
const tableKosong = (headers, labels, opts = {}) =>
  table(
    headers,
    (labels.length ? labels : ['', '', '']).map((l) => [l, ...headers.slice(1).map(() => '')]),
    opts,
  );
const placeholderChart = (title) => BLOK.push({ t: 'placeholder', title });

// Spesifikasi grafik (digambar oleh "Rakit Word")
const chartPie = (title, slices, opts = {}) => ({ kind: 'pie', title, slices, opts });
const chartBar = (title, kategori, series, opts = {}) => ({ kind: 'bar', title, kategori, series, opts });
const chartLine = (title, kategori, series, opts = {}) => ({ kind: 'line', title, kategori, series, opts });
const image = (spec, maxW = 600) => BLOK.push({ t: 'chart', spec, maxW });
const pieSideBySide = (c1, c2) => BLOK.push({ t: 'pies', items: [c1, c2] });

// Output node Bab: return selesai(nomorBab, 'Judul')
const selesai = (bab, judul) => [{ json: { bab, judul, blok: BLOK } }];
// ---- akhir HELPER BERSAMA ----
