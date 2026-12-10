// Menjalankan rantai Code node "Gabung SLA OLA" -> ... -> "Rakit Word" dari
// laporan-performance-ti.workflow.json di Node.js biasa (tanpa n8n).
// Dipakai oleh tools/run-local.js (CLI) dan tests/ (tes otomatis).
//
// Library (docx, jszip, @resvg/resvg-js) dicari di:
//   1. $DEPS/node_modules  (bila env DEPS di-set, cara lama)
//   2. workflows/node_modules (hasil `npm ci` di folder workflows/)
const fs = require('fs');
const path = require('path');

const WORKFLOW_JSON = path.join(__dirname, '..', 'laporan-performance-ti.workflow.json');
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;

const req = (m) => (process.env.DEPS ? require(path.join(process.env.DEPS, 'node_modules', m)) : require(m));

/**
 * @param {object}   opsi
 * @param {string[]} opsi.xlsx         path file .xlsx input
 * @param {string}   [opsi.triggerDate] 'YYYY-MM-DD' = simulasi trigger "Jadwal Bulanan" pada tanggal itu (06:00 WIB)
 * @param {object}   [opsi.form]        simulasi Form Trigger, mis. { 'Periode (YYYY-MM)': '2026-10' }
 * @param {Function} [opsi.log]         dipanggil per node: (nama, ms, ukuranJsonMB)
 * @returns {Promise<{outputs: object, docx: Buffer, hasil: object}>}
 */
async function jalankanRantai({ xlsx, triggerDate, form, log } = {}) {
  if (!xlsx || !xlsx.length) throw new Error('Minimal satu file .xlsx');
  const wf = JSON.parse(fs.readFileSync(WORKFLOW_JSON, 'utf8'));
  const byName = Object.fromEntries(wf.nodes.map((n) => [n.name, n]));
  const next = (name) => wf.connections[name]?.main?.[0]?.[0]?.node;

  const chain = [];
  for (let n = 'Gabung SLA OLA'; n; n = next(n)) {
    chain.push(n);
    if (n === 'Rakit Word') break;
  }

  const outputs = {};
  const dateNowAsli = Date.now;
  if (triggerDate) {
    const t = Date.parse(`${triggerDate}T06:00:00+07:00`);
    if (Number.isNaN(t)) throw new Error(`triggerDate tidak valid: ${triggerDate}`);
    Date.now = () => t;
    outputs['Jadwal Bulanan'] = [{ json: {} }];
  }

  try {
    const formJson = form ? { submittedAt: new Date().toISOString(), formMode: 'production', ...form } : {};
    const inputAwal = xlsx.map((f) => ({
      json: formJson,
      binary: {
        data: {
          fileName: path.basename(f),
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
      },
    }));

    const jalankanNode = async (name, items) => {
      const t0 = dateNowAsli();
      const $input = { all: () => items, first: () => items[0] };
      const $ = (n) => {
        if (!outputs[n]) throw new Error(`Node "${n}" belum dijalankan`);
        return { first: () => outputs[n][0], all: () => outputs[n] };
      };
      const ctx = { helpers: { getBinaryDataBuffer: async (i) => fs.readFileSync(xlsx[i]) } };
      const fn = new AsyncFunction('require', '$input', '$', byName[name].parameters.jsCode);
      let res = await fn.call(ctx, req, $input, $);
      // Tiru serialisasi antar-node n8n (Date -> string, dll.), kecuali binary
      res = res.map((it) => ({ json: JSON.parse(JSON.stringify(it.json)), binary: it.binary }));
      outputs[name] = res;
      if (log) log(name, dateNowAsli() - t0, JSON.stringify(res[0]?.json || {}).length / 1e6);
      return res;
    };

    // Jalur paralel setelah baca SMB
    const [outOla, outSla] = await Promise.all([
      jalankanNode('Baca OLA BMC', inputAwal),
      jalankanNode('Baca SLA BMC', inputAwal),
    ]);

    // Node gabung lalu lanjut rantai normal
    let input = await jalankanNode('Gabung SLA OLA', outOla.concat(outSla));
    for (const name of chain.slice(1)) {
      input = await jalankanNode(name, input);
    }
  } finally {
    Date.now = dateNowAsli;
  }

  const r = outputs['Rakit Word'][0];
  return { outputs, docx: Buffer.from(r.binary.data.data, 'base64'), hasil: r.json };
}

module.exports = { jalankanRantai };
