// Node "Catat Error": satu baris JSON jejak audit untuk setiap eksekusi workflow yang gagal.
const e = $input.first().json;
const err = e.execution?.error || e.trigger?.error || {};

const catatan = {
  waktu: new Date().toISOString(),
  status: 'gagal',
  workflow: { id: e.workflow?.id, nama: e.workflow?.name },
  eksekusi: {
    id: e.execution?.id ?? null,
    mode: e.execution?.mode ?? e.trigger?.mode ?? null,
    url: e.execution?.url ?? null,
    retryOf: e.execution?.retryOf ?? null,
  },
  nodeTerakhir: e.execution?.lastNodeExecuted ?? null,
  error: {
    pesan: err.message ?? String(err),
    node: err.node?.name ?? null,
    stack: String(err.stack ?? '').slice(0, 4000),
  },
};

return [
  {
    json: catatan,
    binary: {
      data: {
        data: Buffer.from(`${JSON.stringify(catatan)}\n`).toString('base64'),
        mimeType: 'application/x-ndjson',
        fileName: 'error.jsonl',
        fileExtension: 'jsonl',
      },
    },
  },
];
