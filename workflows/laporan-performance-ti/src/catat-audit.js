// Node "Catat Audit": satu baris JSON jejak audit untuk setiap laporan yang berhasil dibuat.
const D = $('Gabung SLA OLA').first().json;
const R = $('Rakit Word').first().json;

// Jumlah baris per dataset
const jumlah = (k) => (Array.isArray(D[k]) ? D[k].length : 0);

const catatan = {
  waktu: new Date().toISOString(),
  status: 'sukses',
  workflow: { id: $workflow.id, nama: $workflow.name },
  eksekusi: { id: $execution.id, mode: $execution.mode },
  sumber: D.meta.sumber,
  periode: `${D.meta.PY}-${String(D.meta.PM).padStart(2, '0')}`,
  input: D.meta.fileInput || [],
  jumlahBaris: Object.fromEntries(
    ['incOps', 'soc', 'wo', 'slaInc', 'slaWo', 'olaInc', 'olaWo', 'problem', 'survey'].map((k) => [k, jumlah(k)]),
  ),
  output: {
    nama: R.fileName,
    path: `/files/laporan-ti/output/${R.fileName}`,
    ukuran: R.ukuran,
    sha256: R.sha256,
  },
  bab: R.bab,
  log: D.meta.log,
};

return [
  {
    json: catatan,
    binary: {
      data: {
        data: Buffer.from(`${JSON.stringify(catatan)}\n`).toString('base64'),
        mimeType: 'application/x-ndjson',
        fileName: 'laporan-ti.jsonl',
        fileExtension: 'jsonl',
      },
    },
  },
];
