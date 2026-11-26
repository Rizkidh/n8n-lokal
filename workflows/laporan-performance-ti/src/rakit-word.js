// =============================================================================
// Node n8n : "Rakit Word"
//
// Mengumpulkan blok dari node Bab 1–5, menggambar grafik (SVG -> PNG) dan
// menyusun file .docx: cover, kata pengantar, daftar isi, lalu isi bab.
// Judul bab dinomori otomatis (1, 1.1, 1.1.1) sesuai urutan.
//
// Jenis blok (dibuat lewat helper di src/lib/helpers.js):
//   h1/h2/h3, p, bullet, num, numReset, label, kosong, pageBreak,
//   table, placeholder, chart, pies
// =============================================================================

const docx = require('docx');
const { Resvg } = require('@resvg/resvg-js');

// Urutan bab = urutan node di bawah ini. Tambah/hapus bab cukup ubah daftar ini.
const NODE_BAB = [
  'Bab 1 - Executive Summary',
  'Bab 2 - IT Service Management Performance',
  'Bab 3 - IT Operation & Security Performance',
  'Bab 4 - Data Dukung',
  'Bab 5 - Data Lampiran',
];

const D = $('Baca Excel BMC').first().json;
const CONFIG = D.config;
const { PY, PM, sumber, log } = D.meta;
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
const periode = `${BULAN[PM - 1]} ${PY}`;

const babList = [];
for (const nama of NODE_BAB) {
  let out = null;
  try {
    out = $(nama).first().json;
  } catch (e) {
    out = null;
  }
  if (out && Array.isArray(out.blok)) babList.push(out);
}
babList.sort((a, b) => a.bab - b.bab);
if (!babList.length) throw new Error('Tidak ada output dari node Bab. Pastikan nama node sesuai daftar NODE_BAB.');

// ----------------------------------------------------------------------------
// Lewati bab / sub-bab tanpa data (CONFIG.sembunyikanTanpaData)
//   - Tabel  : berisi data bila opts.ada === true, atau (tanpa opts.ada) ada sel di luar
//              kolom pertama yang terisi selain '', '-', '0', '0 Tiket', 'NIHIL', '…'.
//   - Grafik : ada nilai > 0. Pie SLA berdampingan: salah satu SLA terhitung.
//   - Placeholder grafik / teks abu-abu "Data belum tersedia" = tidak ada data.
//   - Paragraf/daftar hanya menentukan bila sub-bab tidak punya tabel/grafik sama sekali.
// Judul dipertahankan bila isinya sendiri berisi data ATAU salah satu sub-babnya dipertahankan.
// Bab yang semua sub-babnya kosong tidak dibuat. Penomoran & daftar isi menyesuaikan.
// ----------------------------------------------------------------------------
const LEVEL = { h1: 1, h2: 2, h3: 3 };
const selKosong = (v) => {
  const t = String(v ?? '').trim();
  return !t || /^(-|0|0 tiket|nihil)$/i.test(t) || t.includes('…');
};
const adaNilai = (vals) => (vals || []).some((v) => typeof v === 'number' && v !== 0);
function nilaiBlok(b) {
  // true = berisi data, false = wadah kosong, null = netral (teks)
  switch (b.t) {
    case 'table':
      return typeof b.opts?.ada === 'boolean' ? b.opts.ada : b.rows.some((r) => r.slice(1).some((c) => !selKosong(c)));
    case 'chart':
      return b.spec.kind === 'pie'
        ? adaNilai(b.spec.slices.map((x) => x.value))
        : b.spec.series.some((x) => adaNilai(x.values));
    case 'pies':
      return b.items.some((x) => x && x.sla);
    case 'placeholder':
      return false;
    default:
      return null;
  }
}
const dilewati = [];
function pangkas(blok, bab) {
  const root = { judul: true, level: 0, isi: [], anak: [] };
  const stack = [root];
  for (const b of blok) {
    const lv = LEVEL[b.t];
    if (!lv) {
      stack[stack.length - 1].isi.push(b);
      continue;
    }
    while (stack[stack.length - 1].level >= lv) stack.pop();
    const node = { judul: true, level: lv, b, isi: [], anak: [] };
    stack[stack.length - 1].isi.push(node);
    stack[stack.length - 1].anak.push(node);
    stack.push(node);
  }
  const nilai = (node) => {
    const anakAda = node.anak.map(nilai).some(Boolean);
    const wadah = node.isi
      .filter((x) => !x.judul)
      .map(nilaiBlok)
      .filter((v) => v !== null);
    const sendiri = wadah.length
      ? wadah.some(Boolean)
      : !node.anak.length && node.isi.some((x) => ['p', 'bullet', 'num'].includes(x.t));
    node.keep = node.level === 0 || sendiri || anakAda;
    return node.keep;
  };
  nilai(root);
  const out = [];
  const ratakan = (node, jejak) => {
    for (const x of node.isi) {
      if (!x.judul) {
        out.push(x);
        continue;
      }
      const j = [...jejak, x.b.text];
      if (x.keep) {
        out.push(x.b);
        ratakan(x, j);
      } else dilewati.push(`Bab ${bab}: ${j.join(' > ')}`);
    }
  };
  ratakan(root, []);
  return out;
}
const babTampil =
  CONFIG.sembunyikanTanpaData === false
    ? babList
    : babList.map((b) => ({ ...b, blok: pangkas(b.blok, b.bab) })).filter((b) => b.blok.some((x) => x.t === 'h1'));

// Format angka (dipakai label grafik)
const fmtNum = (n) => (n === null || n === undefined || Number.isNaN(n) ? '-' : Math.round(n).toLocaleString('id-ID'));
const fmtPct = (n, d = 2) =>
  n === null || n === undefined || Number.isNaN(n)
    ? '-'
    : n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
const pctOf = (a, b) => (b ? (a / b) * 100 : null);
const potong = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

// ----------------------------------------------------------------------------
// 7. Grafik (SVG -> PNG)
// ----------------------------------------------------------------------------
const PALET = [
  '#4472C4',
  '#ED7D31',
  '#A5A5A5',
  '#FFC000',
  '#5B9BD5',
  '#70AD47',
  '#264478',
  '#9E480E',
  '#636363',
  '#997300',
];
const FONT_SVG = 'Liberation Sans, Arial, Helvetica, sans-serif';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function svgToPng(svg, w) {
  const r = new Resvg(svg, {
    fitTo: { mode: 'width', value: w * 2 },
    font: {
      loadSystemFonts: true,
      fontDirs: ['/usr/share/fonts/liberation'],
      defaultFontFamily: 'Liberation Sans',
      sansSerifFamily: 'Liberation Sans',
    },
    background: '#ffffff',
  });
  return r.render().asPng();
}

function wrapLabel(s, max) {
  const words = String(s).split(/\s+/);
  const lines = [''];
  for (const w of words) {
    if ((lines[lines.length - 1] + ' ' + w).trim().length > max && lines[lines.length - 1]) lines.push(w);
    else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim();
  }
  if (lines.length > 3) {
    lines.length = 3;
    lines[2] = potong(lines[2] + '…', max);
  }
  return lines;
}

function legendSvg(names, colors, y, W) {
  const items = names.map((n, i) => ({ n: potong(n, 40), c: colors[i % colors.length] }));
  const widths = items.map((it) => 22 + it.n.length * 6.2);
  const rows = [[]];
  let cur = 0;
  items.forEach((it, i) => {
    if (cur + widths[i] > W - 40 && rows[rows.length - 1].length) {
      rows.push([]);
      cur = 0;
    }
    rows[rows.length - 1].push({ ...it, w: widths[i] });
    cur += widths[i];
  });
  let out = '';
  rows.forEach((row, ri) => {
    const total = row.reduce((s, it) => s + it.w, 0);
    let x = (W - total) / 2;
    row.forEach((it) => {
      out += `<rect x="${x}" y="${y + ri * 18}" width="11" height="11" fill="${it.c}"/><text x="${x + 15}" y="${y + ri * 18 + 10}" font-size="11" fill="#404040">${esc(it.n)}</text>`;
      x += it.w;
    });
  });
  return { svg: out, h: rows.length * 18 };
}

function chartPie(title, slices, opts = {}) {
  const W = opts.w || 320;
  const H = 260;
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const cx = W / 2;
  const cy = 140;
  const R = 85;
  const r0 = opts.donut ? 45 : 0;
  let a = -Math.PI / 2;
  let body = '';
  slices.forEach((s) => {
    const frac = s.value / total;
    if (frac <= 0) return;
    const a2 = a + frac * Math.PI * 2;
    if (frac >= 0.9999) {
      body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${s.color}"/>`;
      if (r0) body += `<circle cx="${cx}" cy="${cy}" r="${r0}" fill="#fff"/>`;
    } else {
      const large = a2 - a > Math.PI ? 1 : 0;
      const p = (rad, ang) => `${cx + rad * Math.cos(ang)},${cy + rad * Math.sin(ang)}`;
      body += r0
        ? `<path d="M${p(R, a)} A${R},${R} 0 ${large} 1 ${p(R, a2)} L${p(r0, a2)} A${r0},${r0} 0 ${large} 0 ${p(r0, a)} Z" fill="${s.color}" stroke="#fff" stroke-width="1.5"/>`
        : `<path d="M${cx},${cy} L${p(R, a)} A${R},${R} 0 ${large} 1 ${p(R, a2)} Z" fill="${s.color}" stroke="#fff" stroke-width="1.5"/>`;
    }
    a = a2;
  });
  // label
  let lab = '';
  let ly = 70;
  slices.forEach((s, i) => {
    const txt = `${s.label} ${s.text ?? fmtPct(pctOf(s.value, total))}`;
    const x = i % 2 === 0 ? 8 : W - 8;
    const anchor = i % 2 === 0 ? 'start' : 'end';
    const y = i % 2 === 0 ? H - 12 : 44;
    lab += `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="12" font-weight="bold" fill="${s.color}">${esc(txt)}</text>`;
    ly += 16;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${FONT_SVG}">
<rect width="100%" height="100%" fill="#fff"/>
<text x="${W / 2}" y="22" text-anchor="middle" font-size="14" font-weight="bold" fill="#595959">${esc(title)}</text>
${body}${lab}</svg>`;
  return { png: svgToPng(svg, W), w: W, h: H };
}

// series: [{name, values[], color?}] ; kategori: []
function chartBar(title, kategori, series, opts = {}) {
  const W = opts.w || 620;
  const pct = !!opts.percent;
  const horizontal = !!opts.horizontal;
  const allVals = series.flatMap((s) => s.values).filter((v) => v !== null && v !== undefined);
  const ax = niceAxis(opts.min ?? 0, opts.max ?? Math.max(pct ? 1 : 1, ...allVals), !pct, opts.max !== undefined);
  const vmin = ax.min;
  const vmax = ax.max;
  const colors = series.map((s, i) => s.color || PALET[i % PALET.length]);
  const fmtV = opts.fmt || ((v) => (pct ? fmtPct(v) : fmtNum(v)));
  const leg =
    series.length > 1 || opts.legend
      ? legendSvg(
          series.map((s) => s.name),
          colors,
          0,
          W,
        )
      : { svg: '', h: 0 };
  let body = '';
  let H;
  if (!horizontal) {
    const labelLines = kategori.map((k) =>
      wrapLabel(k, Math.max(8, Math.floor((70 / Math.max(1, kategori.length)) * 1.4))),
    );
    const labH = Math.max(...labelLines.map((l) => l.length), 1) * 13 + 8;
    const plotH = opts.h || 220;
    const top = 40;
    const left = 56;
    const right = 16;
    H = top + plotH + labH + leg.h + 14;
    const plotW = W - left - right;
    const y = (v) => top + plotH - ((v - vmin) / (vmax - vmin || 1)) * plotH;
    for (const v of ax.ticks) {
      body += `<line x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}" stroke="#e5e5e5"/><text x="${left - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="#7f7f7f">${esc(pct ? fmtPct(v, ax.dec) : fmtNum(v))}</text>`;
    }
    const groupW = plotW / Math.max(1, kategori.length);
    const barW = Math.min(46, (groupW * 0.75) / series.length);
    kategori.forEach((k, ci) => {
      const gx = left + ci * groupW + (groupW - barW * series.length) / 2;
      series.forEach((s, si) => {
        const v = s.values[ci];
        if (v === null || v === undefined) return;
        const x = gx + si * barW;
        const yv = y(Math.max(vmin, v));
        body += `<rect x="${x}" y="${yv}" width="${barW - 2}" height="${top + plotH - yv}" fill="${colors[si]}"/>`;
        if (opts.labels !== false)
          body += `<text x="${x + barW / 2 - 1}" y="${yv - 4}" text-anchor="middle" font-size="${barW < 18 ? 8 : 10}" fill="#404040">${esc(fmtV(v))}</text>`;
      });
      labelLines[ci].forEach((ln, li) => {
        body += `<text x="${left + ci * groupW + groupW / 2}" y="${top + plotH + 16 + li * 13}" text-anchor="middle" font-size="10.5" fill="#595959">${esc(ln)}</text>`;
      });
    });
    body += `<line x1="${left}" x2="${W - right}" y1="${top + plotH}" y2="${top + plotH}" stroke="#bfbfbf"/>`;
    body += `<g transform="translate(0,${top + plotH + labH + 6})">${leg.svg}</g>`;
  } else {
    const rowH = series.length > 1 ? 10 * series.length + 8 : 20;
    const top = 40;
    const left = Math.min(260, 20 + Math.max(...kategori.map((k) => potong(k, 42).length)) * 6);
    const right = 60;
    const plotH = rowH * kategori.length;
    H = top + plotH + 30 + leg.h;
    const plotW = W - left - right;
    const x = (v) => left + ((v - vmin) / (vmax - vmin || 1)) * plotW;
    for (const v of ax.ticks) {
      body += `<line x1="${x(v)}" x2="${x(v)}" y1="${top}" y2="${top + plotH}" stroke="#eeeeee"/><text x="${x(v)}" y="${top + plotH + 14}" text-anchor="middle" font-size="10" fill="#7f7f7f">${esc(pct ? fmtPct(v, ax.dec) : fmtNum(v))}</text>`;
    }
    if (opts.threshold !== undefined)
      body += `<line x1="${x(opts.threshold)}" x2="${x(opts.threshold)}" y1="${top - 4}" y2="${top + plotH}" stroke="#C00000" stroke-dasharray="4,3"/><text x="${x(opts.threshold)}" y="${top - 7}" text-anchor="middle" font-size="9" fill="#C00000">${esc(fmtPct(opts.threshold, 0))}</text>`;
    const bh = (rowH - 6) / series.length;
    kategori.forEach((k, ci) => {
      const gy = top + ci * rowH + 3;
      body += `<text x="${left - 6}" y="${gy + rowH / 2}" text-anchor="end" font-size="10" fill="#404040">${esc(potong(k, 42))}</text>`;
      series.forEach((s, si) => {
        const v = s.values[ci];
        if (v === null || v === undefined) return;
        const col = opts.threshold !== undefined && v >= opts.threshold && series.length === 1 ? '#C00000' : colors[si];
        body += `<rect x="${left}" y="${gy + si * bh}" width="${Math.max(0, x(v) - left)}" height="${bh - 1}" fill="${col}"/>`;
        body += `<text x="${x(v) + 4}" y="${gy + si * bh + bh - 2}" font-size="${bh < 9 ? 7.5 : 9.5}" fill="#404040">${esc(fmtV(v))}</text>`;
      });
    });
    body += `<g transform="translate(0,${top + plotH + 24})">${leg.svg}</g>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${FONT_SVG}">
<rect width="100%" height="100%" fill="#fff"/>
<text x="${W / 2}" y="22" text-anchor="middle" font-size="14" font-weight="bold" fill="#595959">${esc(title)}</text>
${body}</svg>`;
  return { png: svgToPng(svg, W), w: W, h: H };
}

function chartLine(title, kategori, series, opts = {}) {
  const W = opts.w || 620;
  const pct = !!opts.percent;
  const vals = series.flatMap((s) => s.values).filter((v) => v !== null && v !== undefined);
  const ax = pct
    ? niceAxis(opts.min ?? Math.max(0, Math.min(...vals) - 4), opts.max ?? 100, false, true)
    : niceAxis(0, Math.max(1, ...vals) * 1.15, true, false);
  const vmin = ax.min;
  const vmax = ax.max;
  const colors = series.map((s, i) => s.color || PALET[i % PALET.length]);
  const leg = legendSvg(
    series.map((s) => s.name),
    colors,
    0,
    W,
  );
  const top = 40;
  const left = 56;
  const right = 24;
  const plotH = opts.h || 220;
  const H = top + plotH + 30 + leg.h + 10;
  const plotW = W - left - right;
  const y = (v) => top + plotH - ((v - vmin) / (vmax - vmin || 1)) * plotH;
  const x = (i) => left + (kategori.length === 1 ? plotW / 2 : (i * plotW) / (kategori.length - 1));
  let body = '';
  for (const v of ax.ticks) {
    body += `<line x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}" stroke="#e5e5e5"/><text x="${left - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="#7f7f7f">${esc(pct ? fmtPct(v, ax.dec) : fmtNum(v))}</text>`;
  }
  kategori.forEach((k, i) => {
    body += `<text x="${x(i)}" y="${top + plotH + 16}" text-anchor="middle" font-size="10.5" fill="#595959">${esc(k)}</text>`;
  });
  series.forEach((s, si) => {
    const pts = s.values.map((v, i) => (v === null || v === undefined ? null : [x(i), y(v), v]));
    let d = '';
    let pen = false;
    pts.forEach((p) => {
      if (!p) {
        pen = false;
        return;
      }
      d += `${pen ? 'L' : 'M'}${p[0]},${p[1]} `;
      pen = true;
    });
    body += `<path d="${d}" fill="none" stroke="${colors[si]}" stroke-width="2.5"/>`;
    pts.forEach((p) => {
      if (!p) return;
      body += `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${colors[si]}"/><text x="${p[0]}" y="${p[1] + (si % 2 ? 16 : -8)}" text-anchor="middle" font-size="9.5" fill="#404040">${esc(pct ? fmtPct(p[2]) : fmtNum(p[2]))}</text>`;
    });
  });
  body += `<g transform="translate(0,${top + plotH + 28})">${leg.svg}</g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="${FONT_SVG}">
<rect width="100%" height="100%" fill="#fff"/>
<text x="${W / 2}" y="22" text-anchor="middle" font-size="14" font-weight="bold" fill="#595959">${esc(title)}</text>
${body}</svg>`;
  return { png: svgToPng(svg, W), w: W, h: H };
}

// Sumbu dengan langkah "rapi" (1/2/5 x 10^n); integer=true -> langkah minimal 1
function niceAxis(min, max, integer, fixedMax) {
  let step = niceStep(max - min);
  if (integer) step = Math.max(1, Math.round(step));
  const lo = Math.floor(min / step) * step;
  const hi = fixedMax ? max : Math.max(lo + step, Math.ceil(max / step) * step);
  const ticks = [];
  for (let v = lo; v <= hi + step * 1e-9; v += step) ticks.push(+v.toFixed(6));
  const dec = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
  return { min: lo, max: hi, step, ticks, dec };
}

function niceStep(range) {
  const raw = (range || 1) / 5;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}

// ----------------------------------------------------------------------------
// 8. Pembangun dokumen Word
// ----------------------------------------------------------------------------
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  ImageRun,
  AlignmentType,
  TableOfContents,
  Footer,
  Header,
  PageNumber,
  ShadingType,
  BorderStyle,
  PageBreak,
  LevelFormat,
  VerticalAlign,
  TableLayoutType,
} = docx;

const LEBAR_KONTEN = 9026; // A4 dengan margin 2,54 cm (twip)
const body = [];

function runs(text, base = {}) {
  // **tebal** dalam teks
  const parts = String(text)
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean);
  return parts.map((p) =>
    p.startsWith('**') ? new TextRun({ ...base, text: p.slice(2, -2), bold: true }) : new TextRun({ ...base, text: p }),
  );
}
const para = (text, opt = {}) =>
  body.push(
    new Paragraph({
      children: runs(text, opt.run),
      spacing: { after: 120, line: 300 },
      alignment: opt.align ?? AlignmentType.JUSTIFIED,
      indent: opt.indent,
      ...opt.p,
    }),
  );
const bullet = (text, level = 0) =>
  body.push(
    new Paragraph({
      children: runs(text),
      bullet: { level },
      spacing: { after: 60, line: 276 },
      alignment: AlignmentType.LEFT,
    }),
  );
const numbered = (text, ref = 'angka') =>
  body.push(
    new Paragraph({
      children: runs(text),
      numbering: { reference: ref, level: 0, instance: numInstance },
      spacing: { after: 60, line: 276 },
    }),
  );
let numInstance = 1;
const newList = () => {
  numInstance++;
};
const keterangan = (judul = 'Keterangan:') =>
  body.push(
    new Paragraph({ children: [new TextRun({ text: judul, bold: true })], spacing: { before: 120, after: 60 } }),
  );
const kosong = (txt = CONFIG.kosong) =>
  body.push(
    new Paragraph({ children: [new TextRun({ text: txt, italics: true, color: '808080' })], spacing: { after: 120 } }),
  );
const pageBreak = () => body.push(new Paragraph({ children: [new PageBreak()] }));

const counters = [0, 0, 0, 0];
function heading(level, title) {
  counters[level - 1]++;
  for (let i = level; i < counters.length; i++) counters[i] = 0;
  const num = counters.slice(0, level).join('.');
  const lv = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4][
    level - 1
  ];
  body.push(new Paragraph({ heading: lv, children: [new TextRun({ text: `${num}  ${title}` })], keepNext: true }));
  return num;
}
const h1 = (t) => {
  if (counters[0] > 0) pageBreak();
  return heading(1, t);
};
const h2 = (t) => heading(2, t);
const h3 = (t) => heading(3, t);
const h4 = (t) => heading(4, t);

function image(chart, maxW = 600) {
  const w = Math.min(maxW, chart.w);
  const h = Math.round((chart.h * w) / chart.w);
  body.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 120 },
      keepNext: false,
      children: [new ImageRun({ type: 'png', data: chart.png, transformation: { width: w, height: h } })],
    }),
  );
}

function placeholderChart(judul) {
  const border = { style: BorderStyle.DASHED, size: 6, color: 'A6A6A6' };
  body.push(
    new Table({
      width: { size: LEBAR_KONTEN, type: WidthType.DXA },
      rows: [
        new TableRow({
          height: { value: 1700, rule: 'atLeast' },
          children: [
            new TableCell({
              verticalAlign: VerticalAlign.CENTER,
              borders: { top: border, bottom: border, left: border, right: border },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: judul, bold: true, color: '7F7F7F' })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: 'Grafik — data belum tersedia', italics: true, color: 'A6A6A6' })],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  );
  body.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
}

const cellBorder = { style: BorderStyle.SINGLE, size: 4, color: '7F7F7F' };
const borders = { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder };
// headers: [] ; rows: [[]] ; opts: {widths: [rasio], align: ['left'|'center'|'right'], boldLast, fontSize}
function table(headers, rows, opts = {}) {
  const n = headers.length;
  const ratio = opts.widths || headers.map(() => 1);
  const tot = ratio.reduce((a, b) => a + b, 0);
  const widths = ratio.map((r) => Math.floor((r / tot) * LEBAR_KONTEN));
  const size = opts.fontSize || 19;
  const align = (i) =>
    ({ left: AlignmentType.LEFT, center: AlignmentType.CENTER, right: AlignmentType.RIGHT })[
      (opts.align || [])[i] || (i === 0 ? 'left' : 'center')
    ];
  const cell = (text, i, header, bold) =>
    new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      borders,
      verticalAlign: VerticalAlign.CENTER,
      shading: header ? { type: ShadingType.CLEAR, color: 'auto', fill: CONFIG.warnaHeaderTabel } : undefined,
      margins: { top: 40, bottom: 40, left: 80, right: 80 },
      children: String(text ?? '')
        .split('\n')
        .map(
          (line) =>
            new Paragraph({
              alignment: header ? AlignmentType.CENTER : align(i),
              children: runs(line, { size, bold: header || bold, color: header ? 'FFFFFF' : undefined }),
            }),
        ),
    });
  const trs = [new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, i, true)) })];
  rows.forEach((r, ri) =>
    trs.push(
      new TableRow({
        cantSplit: true,
        children: Array.from({ length: n }, (_, i) => cell(r[i], i, false, opts.boldLast && ri === rows.length - 1)),
      }),
    ),
  );
  body.push(
    new Table({
      width: { size: LEBAR_KONTEN, type: WidthType.DXA },
      columnWidths: widths,
      layout: TableLayoutType.FIXED,
      rows: trs,
    }),
  );
  body.push(new Paragraph({ spacing: { after: 160 }, children: [] }));
}

// Dua pie SLA berdampingan
function pieSideBySide(c1, c2) {
  // dua grafik dalam satu baris (tabel tanpa border)
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const nb = { top: none, bottom: none, left: none, right: none };
  const mk = (c) =>
    new TableCell({ borders: nb, width: { size: LEBAR_KONTEN / 2, type: WidthType.DXA }, children: [c] });
  const img = (spec) => {
    if (!spec.sla)
      return new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: `${spec.title}`, bold: true, color: '7F7F7F' }),
          new TextRun({ text: ' — data belum tersedia', italics: true, color: 'A6A6A6' }),
        ],
      });
    const ch = chartPie(
      spec.title,
      [
        {
          label: 'Missed',
          value: spec.sla.miss,
          color: '#ED7D31',
          text: fmtPct(pctOf(spec.sla.miss, spec.sla.met + spec.sla.miss)),
        },
        { label: 'Met', value: spec.sla.met, color: spec.warna || '#70AD47', text: fmtPct(spec.sla.pct) },
      ],
      { w: 300 },
    );
    return new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new ImageRun({
          type: 'png',
          data: ch.png,
          transformation: { width: 280, height: Math.round((ch.h * 280) / ch.w) },
        }),
      ],
    });
  };
  body.push(
    new Table({
      width: { size: LEBAR_KONTEN, type: WidthType.DXA },
      columnWidths: [LEBAR_KONTEN / 2, LEBAR_KONTEN / 2],
      rows: [new TableRow({ children: [mk(img(c1)), mk(img(c2))] })],
    }),
  );
  body.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
}

// ----------------------------------------------------------------------------
// 9. Cover, kata pengantar, daftar isi
// ----------------------------------------------------------------------------
// ---- Cover ------------------------------------------------------------------
const cover = [
  new Paragraph({
    spacing: { before: 1200 },
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: 'LAPORAN', bold: true, size: 32 })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: CONFIG.judul.replace(/^LAPORAN\s+/i, ''), bold: true, size: 32 })],
  }),
  new Paragraph({
    spacing: { before: 4200 },
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: `PERIODE ${periode.toUpperCase()}`, bold: true, size: 28 })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: `KLASIFIKASI DOKUMEN : ${CONFIG.klasifikasi}`, bold: true, size: 28 })],
  }),
];

// ---- Kata pengantar & daftar isi --------------------------------------------
body.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 240 },
    children: [new TextRun({ text: 'KATA PENGANTAR', bold: true, size: 26 })],
  }),
);
para(
  `Laporan Performance IT dibuat sebagai bagian dari kegiatan monitoring dan evaluasi oleh unit ${CONFIG.unit} dalam mengelola layanan IT yang meliputi IT Service Management, Jaringan, Security, Infrastruktur Data Center, Performansi Aplikasi, Performansi Database, Performansi Service Desk, Performansi End User dan Pengelolaan Aset.`,
);
para(
  'Laporan ini bertujuan untuk menginformasikan perkembangan kondisi infrastruktur IT dan pengelolaan layanan IT dalam jangka waktu satu bulan.',
);
pageBreak();
body.push(
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 240 },
    children: [new TextRun({ text: 'DAFTAR ISI', bold: true, size: 26 })],
  }),
);
body.push(new TableOfContents('Daftar Isi', { hyperlink: true, headingStyleRange: '1-3' }));
pageBreak();

// ----------------------------------------------------------------------------
// 10. Render blok dari setiap bab
// ----------------------------------------------------------------------------
const renderChart = (s) =>
  s.kind === 'pie'
    ? chartPie(s.title, s.slices, s.opts)
    : s.kind === 'line'
      ? chartLine(s.title, s.kategori, s.series, s.opts)
      : chartBar(s.title, s.kategori, s.series, s.opts);

for (const bab of babTampil) {
  for (const b of bab.blok) {
    switch (b.t) {
      case 'h1':
        h1(b.text);
        break;
      case 'h2':
        h2(b.text);
        break;
      case 'h3':
        h3(b.text);
        break;
      case 'p':
        para(b.text);
        break;
      case 'bullet':
        bullet(b.text, b.level || 0);
        break;
      case 'num':
        numbered(b.text);
        break;
      case 'numReset':
        newList();
        break;
      case 'label':
        keterangan(b.text);
        break;
      case 'kosong':
        kosong(b.text);
        break;
      case 'pageBreak':
        pageBreak();
        break;
      case 'table':
        table(b.headers, b.rows, b.opts || {});
        break;
      case 'placeholder':
        placeholderChart(b.title);
        break;
      case 'chart':
        image(renderChart(b.spec), b.maxW || 600);
        break;
      case 'pies':
        pieSideBySide(b.items[0], b.items[1]);
        break;
      default:
        para(`[blok tidak dikenal: ${b.t}]`);
    }
  }
}

// ----------------------------------------------------------------------------
// 10. Rakit dokumen
// ----------------------------------------------------------------------------
const headerFooter = {
  headers: {
    default: new Header({
      children: [
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [
            new TextRun({
              text: `Laporan Performance Layanan TI — ${periode}  |  ${CONFIG.klasifikasi}`,
              size: 16,
              color: '7F7F7F',
            }),
          ],
        }),
      ],
    }),
  },
  footers: {
    default: new Footer({
      children: [
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [new TextRun({ children: [PageNumber.CURRENT], size: 20 })],
        }),
      ],
    }),
  },
};
const page = { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } };

const doc = new Document({
  creator: CONFIG.unit,
  title: `${CONFIG.judul} ${periode}`,
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: CONFIG.font, size: 22 } } },
    paragraphStyles: [
      {
        id: 'Heading1',
        name: 'Heading 1',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { size: 28, bold: true, color: '1F3864' },
        paragraph: { spacing: { before: 240, after: 160 }, outlineLevel: 0 },
      },
      {
        id: 'Heading2',
        name: 'Heading 2',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { size: 24, bold: true, color: '1F3864' },
        paragraph: { spacing: { before: 220, after: 120 }, outlineLevel: 1 },
      },
      {
        id: 'Heading3',
        name: 'Heading 3',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { size: 22, bold: true, color: '2F5496' },
        paragraph: { spacing: { before: 180, after: 100 }, outlineLevel: 2 },
      },
      {
        id: 'Heading4',
        name: 'Heading 4',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { size: 22, bold: true, italics: true, color: '2F5496' },
        paragraph: { spacing: { before: 120, after: 80 }, outlineLevel: 3 },
      },
    ],
  },
  numbering: {
    config: [
      {
        reference: 'angka',
        levels: [
          {
            level: 0,
            format: LevelFormat.DECIMAL,
            text: '%1.',
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 360, hanging: 360 } } },
          },
        ],
      },
    ],
  },
  sections: [
    { properties: { page }, children: cover },
    { properties: { page, pageNumbers: { start: 2 } }, ...headerFooter, children: body },
  ],
});

const buffer = await Packer.toBuffer(doc);

const fileName = `Laporan_Performance_Layanan_TI_${BULAN[PM - 1]}_${PY}.docx`;

return [
  {
    json: {
      sumber,
      fileName,
      periode,
      bab: babTampil.map((b) => `${b.bab}. ${b.judul} (${b.blok.length} blok)`),
      dilewati,
      log,
    },
    binary: {
      data: {
        data: buffer.toString('base64'),
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        fileName,
        fileExtension: 'docx',
      },
    },
  },
];
