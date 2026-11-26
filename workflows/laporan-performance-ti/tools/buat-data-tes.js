// Membuat Excel DUMMY berformat export BMC untuk menguji laporan bulanan.
// Data acak tetapi deterministik (seed tetap), rentang Nov 2025 s.d. 1 Des 2026, sehingga bisa
// menguji: filter bulan dari tanggal trigger, pergantian tahun (tabel 3 bulan Januari),
// data sesudah bulan laporan (1 Des), tiket ganda antar-file, dan event SOC di file SLA.
//
// Persiapan (sekali):  cd workflows && npm ci
// Pemakaian:           node tools/buat-data-tes.js [folder-output]
//                      (default: local-files/laporan-ti/tes/)
const fs = require('fs');
const path = require('path');

const JSZip = process.env.DEPS ? require(path.join(process.env.DEPS, 'node_modules', 'jszip')) : require('jszip');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', '..', 'local-files', 'laporan-ti', 'tes'));

// ---- acak deterministik -------------------------------------------------------
let seed = 20261201;
const rnd = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const weighted = (pairs) => {
  let x = rnd() * pairs.reduce((s, p) => s + p[1], 0);
  for (const [v, w] of pairs) {
    if ((x -= w) < 0) return v;
  }
  return pairs[0][0];
};

// ---- penulis xlsx minimal (inline string, tanggal sebagai serial Excel) -----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const colName = (i) => {
  let s = '';
  for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s;
  return s;
};
const serial = (d) => (d.getTime() - Date.UTC(1899, 11, 30)) / 86400000;
function sheetXml(rows) {
  const out = rows
    .map(
      (r, ri) =>
        `<row r="${ri + 1}">${r
          .map((v, ci) => {
            const ref = `${colName(ci)}${ri + 1}`;
            if (v === null || v === undefined || v === '') return '';
            if (v instanceof Date) return `<c r="${ref}" s="1"><v>${serial(v)}</v></c>`;
            if (typeof v === 'number') return `<c r="${ref}"><v>${v}</v></c>`;
            return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
          })
          .join('')}</row>`,
    )
    .join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${out}</sheetData></worksheet>`;
}
async function tulisXlsx(file, sheets) {
  const zip = new JSZip();
  const ns = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  );
  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${ns}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
  );
  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ns}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rIdS" Type="${ns}/styles" Target="styles.xml"/></Relationships>`,
  );
  zip.file(
    'xl/styles.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm:ss"/></numFmts><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs></styleSheet>',
  );
  sheets.forEach((s, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s.rows)));
  fs.writeFileSync(path.join(OUT, file), await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}

// ---- master data (mengikuti nilai di export BMC asli) ------------------------------
const MONTH_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const SITE = [
  ['Kantor Pusat', 55],
  ['DAOP 1 Jakarta', 12],
  ['DAOP 2 Bandung', 6],
  ['DAOP 3 Cirebon', 5],
  ['DAOP 4 Semarang', 5],
  ['DIVRE III Palembang', 4],
  ['Balai Yasa Manggarai', 3],
  ['LRT Jabodebek', 3],
];
const APLIKASI = [
  'Rail Document System V3 (To Be)',
  'Rail Ticket System 4.0 (Core)',
  'Payment Gateway',
  'ROLink',
  'RTS 4.0 KCI',
  'Check Seat Passenger (CSP) Mobile',
  'Railway Management System',
  'Email Collaboration',
];
const KAT_INC = {
  aplikasi: () => {
    const app = pick(APLIKASI);
    return {
      'OpCat 1': 'Gangguan Aplikasi',
      'OpCat 2': pick([
        'Gangguan Aplikasi Collaboration',
        'Gangguan Aplikasi Marketing & Sales',
        'Gangguan Aplikasi Operasi KA',
        'Gangguan Aplikasi Finance',
      ]),
      'OpCat 3': weighted([
        ['Gangguan Fungsi/Fitur/menu', 6],
        ['Gangguan Login Aplikasi', 3],
        ['Gangguan Access', 2],
      ]),
      'ProCat 2': app,
      Aplikasi: app,
      Summary: `Gangguan Aplikasi ${app}`,
      Penyebab: pick([
        'Bug pada fitur setelah deployment',
        'Session timeout pada server aplikasi',
        'Koneksi database penuh',
      ]),
      Perbaikan: pick(['Rollback versi aplikasi', 'Restart service aplikasi', 'Penambahan pool koneksi database']),
      Pencegahan: pick(['Uji regresi sebelum deployment', 'Monitoring resource server', 'Tuning konfigurasi aplikasi']),
    };
  },
  network: () => {
    const s = pick([
      'Gangguan Metronet DCC (DCI) - DCD (BDx) Lintasarta',
      'Gangguan Metronet DC KP - DCC (DCI) Iforte',
      'Gangguan IP Transit Lintasarta',
      'Gangguan Internet Dedicated Fiberstar',
      'Link SD-WAN Stasiun Down',
      'Link SDWAN Daop Down',
      'Internet Lambat Kantor Pusat',
    ]);
    return {
      'OpCat 1': 'Gangguan Network',
      'OpCat 2': 'Gangguan Jaringan',
      'OpCat 3': /sd-?wan/i.test(s)
        ? s.includes('SD-WAN')
          ? 'SD-WAN'
          : 'SDWAN'
        : /metronet/i.test(s)
          ? 'Metronet'
          : /internet|transit/i.test(s)
            ? 'Internet'
            : 'LAN',
      'ProCat 2': 'Network',
      Summary: s,
      Penyebab: pick(['Fiber optik putus', 'Perangkat router hang', 'Gangguan dari sisi provider']),
      Perbaikan: pick(['Penyambungan FO oleh provider', 'Restart router', 'Failover ke link backup']),
      Pencegahan: 'Monitoring link 24 jam',
    };
  },
  perangkat: () => ({
    'OpCat 1': 'Gangguan Perangkat',
    'OpCat 2': 'Perangkat End User',
    'OpCat 3': weighted([
      ['Laptop/PC', 5],
      ['Printer', 3],
      ['Locotrack GPS', 2],
    ]),
    'ProCat 2': 'End User Device',
    Summary: 'Kendala perangkat kerja',
  }),
  pusdalyan: () => {
    const o2 = pick(['PIDS', 'CCTV', 'Wifi']);
    return {
      'OpCat 1': 'Gangguan Pusdalyan',
      'OpCat 2': o2,
      'OpCat 3': `${o2} Stasiun Tidak Berfungsi`,
      'ProCat 2': 'Pusdalyan',
      Summary: `Gangguan ${o2} Stasiun`,
      'Sarana (Pusdalyan)': o2,
    };
  },
  security: () => ({
    'OpCat 1': 'Gangguan Security',
    'OpCat 2': 'Gangguan Keamanan IT',
    'OpCat 3': 'Virus/Malware Endpoint',
    'ProCat 2': 'Security - Endpoint',
    Summary: 'Terdeteksi malware pada endpoint',
  }),
};
const KAT_WO = [
  [{ 'OpCat 1': 'Layanan Akun & Akses', 'OpCat 2': 'Reset Password', 'OpCat 3': 'Reset password email' }, 4],
  [{ 'OpCat 1': 'Layanan Akun & Akses', 'OpCat 2': 'Pembuatan Akun', 'OpCat 3': 'Pembuatan akun aplikasi' }, 3],
  [{ 'OpCat 1': 'Layanan Aplikasi', 'OpCat 2': 'Permintaan Data', 'OpCat 3': 'Penarikan data aplikasi' }, 3],
  [{ 'OpCat 1': 'Layanan Perangkat', 'OpCat 2': 'Instalasi', 'OpCat 3': 'Instalasi software' }, 2],
  [
    {
      'OpCat 1': 'Layanan Security',
      'OpCat 2': 'Pentest & Vulnerability',
      'OpCat 3': 'scan vulnerability pada server (Qualys)',
    },
    1,
  ],
  [{ 'OpCat 1': 'Layanan Jaringan', 'OpCat 2': 'Akses Jaringan', 'OpCat 3': 'Permintaan akses VPN' }, 2],
];
const SOC_EVENT = [
  ['Brute Force Attempt', 'Palo Alto Firewall', 'Credential Access'],
  ['Port Scanning', 'Fortigate', 'Reconnaissance'],
  ['Malware Callback', 'SentinelOne', 'Command and Control'],
  ['SQL Injection Attempt', 'WAF F5', 'Initial Access'],
  ['Phishing Email', 'Email Gateway', 'Initial Access'],
];
const GRUP = {
  tier1: 'IT Service Desk',
  kp: ['Network Operation', 'Application Support', 'Data Center Operation', 'End User Support'],
  daerah: (site) => `IT Support ${site}`,
  tier3: 'Vendor Principal',
};

// ---- generator -------------------------------------------------------------------
const BULAN = [];
for (let k = 2025 * 12 + 10; k <= 2026 * 12 + 11; k++) BULAN.push({ y: Math.floor(k / 12), m: (k % 12) + 1 });
const inc = [];
const wo = [];
const ringkas = {};
let noInc = 400000;
let noWo = 220000;

const tglAcak = (y, m, hanyaTgl1) =>
  new Date(
    Date.UTC(
      y,
      m - 1,
      hanyaTgl1 ? 1 : int(1, new Date(Date.UTC(y, m, 0)).getUTCDate()),
      hanyaTgl1 ? int(0, 5) : int(0, 23),
      int(0, 59),
      int(0, 59),
    ),
  );
const tambahMenit = (d, n) => new Date(d.getTime() + n * 60000);
const dasar = (y, m, d) => ({
  Year: String(y),
  Month: String(m),
  'Month Name': `${MONTH_EN[m - 1]}  `,
  'Submit Date': d,
});

BULAN.forEach(({ y, m }, idx) => {
  const sebagian = y === 2026 && m === 12; // hanya 1 Desember dini hari (export diambil tgl 1)
  const key = `${y}-${String(m).padStart(2, '0')}`;
  const r = (ringkas[key] = { incOps: 0, soc: 0, wo: 0, im: 0, ix: 0, wm: 0, wx: 0 });
  const pBreach = 0.08 + (0.12 * (1 + Math.sin(idx / 2))) / 2; // SLA naik-turun antar bulan
  const nOps = sebagian ? 4 : 30 + idx * 2;
  const nSoc = sebagian ? 6 : 50 + idx * 4;
  const nWo = sebagian ? 3 : 25 + idx * 2;

  for (let i = 0; i < nOps; i++) {
    const d = tglAcak(y, m, sebagian);
    const kat =
      KAT_INC[
        weighted([
          ['aplikasi', 40],
          ['network', 20],
          ['perangkat', 20],
          ['pusdalyan', 15],
          ['security', 5],
        ])
      ]();
    const site = kat['OpCat 1'] === 'Gangguan Perangkat' && rnd() < 0.7 ? 'Kantor Pusat' : weighted(SITE);
    const breach = rnd() < pBreach;
    const status = weighted([
      ['Closed', 50],
      ['Resolved', 30],
      ['Pending', 10],
      ['Assigned', 10],
    ]);
    const selesai = /closed|resolved/i.test(status) ? tambahMenit(d, int(15, breach ? 4000 : 600)) : null;
    const tier = weighted([
      ['tier1', 35],
      ['kp', 40],
      ['daerah', site === 'Kantor Pusat' ? 0 : 20],
      ['tier3', 5],
    ]);
    inc.push({
      'No. Incident': `INC0000${++noInc}`,
      ...dasar(y, m, d),
      Status: status,
      Priority: weighted([
        ['Low', 4],
        ['Medium', 3],
        ['High', 2],
        ['Critical', 1],
      ]),
      Summary: kat.Summary,
      'Detail Note': `Laporan gangguan: ${kat.Summary}`,
      ...kat,
      'ProCat 1': 'Infrastucture',
      'Incident Type': 'User Service Restoration',
      'SLM Status': breach ? 'Service Targets Breached' : 'Within the Service Target',
      Assignee: pick(['IT Service Desk 1', 'IT Service Desk 2']),
      'Resolved By': selesai
        ? tier === 'tier1'
          ? GRUP.tier1
          : tier === 'kp'
            ? pick(GRUP.kp)
            : tier === 'daerah'
              ? GRUP.daerah(site)
              : GRUP.tier3
        : '',
      'Resolved Date': selesai,
      'Closed Date': status === 'Closed' ? tambahMenit(selesai, int(60, 2000)) : null,
      'Site Group': site,
      Site: site === 'Kantor Pusat' ? '9000 - INFORMATION SYSTEM' : site,
      _tier: tier,
    });
    r.incOps++;
    breach ? r.ix++ : r.im++;
  }
  for (let i = 0; i < nSoc; i++) {
    const d = tglAcak(y, m, sebagian);
    const [ev, log, cat] = pick(SOC_EVENT);
    const s = tambahMenit(d, int(0, 2));
    inc.push({
      'No. Incident': `INC0000${++noInc}`,
      ...dasar(y, m, d),
      Status: rnd() < 0.95 ? 'Closed' : 'Assigned',
      Priority: weighted([
        ['Low', 6],
        ['Medium', 3],
        ['High', 1],
      ]),
      Summary: 'AGIT SOAR Automation',
      'Detail Note': `Severity : ${pick(['LOW', 'MEDIUM', 'HIGH'])}\nCase ID : ${int(100000, 999999)}\nSec. Event : ${ev}\nLog Source : ${log}\nThreat Category : ${cat}`,
      'OpCat 1': 'Gangguan Security',
      'OpCat 2': 'Gangguan Keamanan IT',
      'OpCat 3': weighted([
        ['SOC Internal Mitigated', 5],
        ['SOC Eksternal Mitigated', 4],
        ['Aktivitas mencurigakan', 1],
      ]),
      'ProCat 1': 'Infrastucture',
      'ProCat 2': 'Security - SOC',
      'ProCat 3': 'Security Incident - Network Security',
      'Incident Type': 'Infrastructure Event',
      'SLM Status': 'Within the Service Target',
      Assignee: 'IT Service Desk 1',
      'Resolved By': 'IT Service Desk',
      'Resolved Date': s,
      'Closed Date': tambahMenit(s, 1),
      'Site Group': weighted(SITE),
      Site: '9000 - INFORMATION SYSTEM',
      _soc: true,
    });
    r.soc++;
  }
  for (let i = 0; i < nWo; i++) {
    const d = tglAcak(y, m, sebagian);
    const kat = weighted(KAT_WO);
    const breach = rnd() < pBreach * 0.7;
    const site = weighted(SITE);
    const tier = weighted([
      ['tier1', 50],
      ['kp', 35],
      ['daerah', site === 'Kantor Pusat' ? 0 : 15],
    ]);
    const selesai = tambahMenit(d, int(30, breach ? 9000 : 2000));
    wo.push({
      'Work Order ID': `WO0000000${++noWo}`,
      ...dasar(y, m, d),
      Priority: weighted([
        ['Low', 6],
        ['Medium', 3],
        ['High', 1],
      ]),
      Status: weighted([
        ['Closed', 70],
        ['Completed', 20],
        ['Pending', 10],
      ]),
      Summary: kat['OpCat 2'],
      'Detail Note': 'Penjelasan Detail Permintaan: -',
      ...kat,
      'Site Group': site,
      Site: site,
      'SLM Status': breach ? 'Service Targets Breached' : 'Within the Service Target',
      Assignee: 'IT Service Desk 1',
      'Completed by': tier === 'tier1' ? GRUP.tier1 : tier === 'kp' ? pick(GRUP.kp) : GRUP.daerah(site),
      'Completed Date': selesai,
      'Closed Date': tambahMenit(selesai, int(60, 3000)),
      _tier: tier,
    });
    r.wo++;
    breach ? r.wx++ : r.wm++;
  }
});

// ---- susun sheet ------------------------------------------------------------------
const H_INC = [
  'No. Incident',
  'Year',
  'Month',
  'Month Name',
  'Submit Date',
  'Status',
  'Priority',
  'Summary',
  'Detail Note',
  'Penyebab',
  'Perbaikan',
  'Pencegahan',
  'OpCat 1',
  'OpCat 2',
  'OpCat 3',
  'ProCat 1',
  'ProCat 2',
  'ProCat 3',
  'Aplikasi',
  'Incident Type',
  'SLM Status',
  'Assignee',
  'Resolved By',
  'Resolved By User',
  'Resolved Date',
  'Closed Date',
  'Site Group',
  'Site',
  'Vendor Ticket',
  'Sarana (Pusdalyan)',
];
const H_WO = [
  'Work Order ID',
  'Year',
  'Month',
  'Month Name',
  'Submit Date',
  'Priority',
  'Status',
  'Summary',
  'Detail Note',
  'OpCat 1',
  'OpCat 2',
  'OpCat 3',
  'Site Group',
  'Site',
  'SLM Status',
  'Assignee',
  'Completed by',
  'Completed Date',
  'Closed Date',
];
const H_SLA_INC = [
  'No. Incident',
  'Submit Date',
  'SVTTitle',
  'MeasurementStatus',
  'Assigned Group',
  'OpCat 1',
  'OpCat 3',
  'Site Group',
];
const H_SLA_WO = [
  'Work Order ID',
  'Submit Date',
  'SVTTitle',
  'MeasurementStatus',
  'Assigned Group',
  'OpCat 1',
  'Site Group',
];
const H_PROB = ['Problem ID', 'Submit Date', 'Status', 'Summary', 'Area Problem', 'Kategori RCA'];
const ke = (h, rows) => [h, ...rows.map((o) => h.map((k) => o[k] ?? ''))];
const grupSla = (o) =>
  o._tier === 'tier1'
    ? GRUP.tier1
    : o._tier === 'kp'
      ? pick(GRUP.kp)
      : o._tier === 'daerah'
        ? GRUP.daerah(o['Site Group'])
        : GRUP.tier3;
const metMiss = (o) => (/breach/i.test(o['SLM Status']) ? 'Missed' : 'Met');

// File SLA: setiap tiket non-SOC 1 baris + sebagian event SOC (harus DIABAIKAN oleh workflow)
const slaInc = inc
  .filter((o) => !o._soc || rnd() < 0.05)
  .map((o) => ({
    ...o,
    SVTTitle: o._soc ? 'SOC Response' : 'Incident Resolution Time',
    MeasurementStatus: metMiss(o),
    'Assigned Group': o._soc ? GRUP.tier1 : grupSla(o),
  }));
const slaWo = wo.map((o) => ({
  ...o,
  SVTTitle: 'Work Order Completion Time',
  MeasurementStatus: metMiss(o),
  'Assigned Group': grupSla(o),
}));

// Problem: 3–8 per bulan, gabungan file Closed & Open
const prob = [];
let noProb = 1000;
BULAN.filter((b) => !(b.y === 2026 && b.m === 12)).forEach(({ y, m }) => {
  for (let i = int(3, 8); i > 0; i--) {
    prob.push({
      'Problem ID': `PBI0000${++noProb}`,
      'Submit Date': tglAcak(y, m),
      Status: rnd() < 0.6 ? 'Closed' : 'Open',
      Summary: 'Gangguan berulang',
      'Area Problem': pick(['Aplikasi', 'Jaringan', 'Data Center', 'End User Device']),
      'Kategori RCA': pick(['Human Error', 'Bug Aplikasi', 'Kapasitas', 'Hardware Failure', 'Provider']),
    });
  }
});

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // Incident kumulatif: 2 baris judul di atas header (seperti "Report BMC.xlsx")
  await tulisXlsx('report incident (kumulatif).xlsx', [
    { name: 'Incident All', rows: [['Incident'], ['Incident by Data Tes'], ...ke(H_INC, inc)] },
  ]);
  await tulisXlsx('report work order (kumulatif).xlsx', [{ name: 'Work Order All', rows: ke(H_WO, wo) }]);
  await tulisXlsx('SLA incident (kumulatif).xlsx', [{ name: 'SLA Incident', rows: ke(H_SLA_INC, slaInc) }]);
  await tulisXlsx('SLA work order (kumulatif).xlsx', [{ name: 'SLA WO', rows: ke(H_SLA_WO, slaWo) }]);
  await tulisXlsx('Problem All - Closed.xlsx', [
    {
      name: 'Problem',
      rows: ke(
        H_PROB,
        prob.filter((p) => p.Status === 'Closed'),
      ),
    },
  ]);
  await tulisXlsx('Problem All - Open.xlsx', [
    {
      name: 'Problem',
      rows: ke(
        H_PROB,
        prob.filter((p) => p.Status === 'Open'),
      ),
    },
  ]);
  // Export ulang November: 25 tiket yang SAMA dengan file kumulatif -> tidak boleh terhitung dua kali
  const dupNov = inc.filter((o) => o.Year === '2026' && o.Month === '11').slice(0, 25);
  await tulisXlsx('report incident Nov 2026 (export ulang - duplikat).xlsx', [
    { name: 'Incident All', rows: ke(H_INC, dupNov) },
  ]);

  const pct = (met, miss) => ((met / (met + miss)) * 100).toFixed(2).replace('.', ',') + '%';
  const baris = Object.entries(ringkas).map(
    ([k, r]) =>
      `${k}   ${String(r.incOps).padStart(7)} ${String(r.soc).padStart(6)} ${String(r.wo).padStart(6)}   ${pct(r.im, r.ix).padStart(8)} ${pct(r.wm, r.wx).padStart(8)}`,
  );
  const teks = [
    'KUNCI JAWABAN DATA TES (dihasilkan tools/buat-data-tes.js)',
    '',
    'Bulan     Inc ops    SOC     WO    SLA INC   SLA SR   (SLA = Met / (Met + Missed))',
    ...baris,
    '',
    'Catatan:',
    '- 2026-12 hanya berisi tiket tanggal 1 Des dini hari (export diambil tgl 1). Laporan November',
    '  yang dibuat 1 Des harus MENGABAIKAN baris ini.',
    '- File "export ulang - duplikat" berisi 25 tiket November yang sama: jumlah November tidak boleh bertambah.',
    `- File SLA incident memuat ${slaInc.filter((o) => o._soc).length} baris event SOC: harus diabaikan pada perhitungan SLA.`,
    '',
    'Uji (dari folder workflows/laporan-performance-ti):',
    '  TRIGGER_DATE=2026-12-01 -> laporan November 2026 (bulan normal)',
    '  TRIGGER_DATE=2026-01-01 -> laporan Desember 2025 (tren Jan–Des 2025; hanya Nov & Des yang berisi data)',
    '  TRIGGER_DATE=2026-02-01 -> laporan Januari 2026 (tabel 3 bulan: Nov 2025, Des 2025, Jan 2026)',
    '  TRIGGER_DATE=2025-11-01 -> gagal: tidak ada data Oktober 2025',
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'KUNCI-JAWABAN.txt'), teks + '\n');
  console.log(teks);
  console.log('\nDitulis ke:', OUT);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
