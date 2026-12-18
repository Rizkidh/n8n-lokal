// Menyusun penanganan-error.workflow.json dari src/ (node build.js [--check]).
const fs = require('fs');
const path = require('path');

// Isi file di src/
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');

// Lokasi log audit (di dalam N8N_RESTRICT_FILE_ACCESS_TO=/files)
const FILE_AUDIT = '/files/audit/error.jsonl';

const workflow = {
  id: 'PenangananError1',
  name: 'Penanganan Error (Audit)',
  nodes: [
    {
      id: 'c0e7a1b0-0001-4e11-9a01-000000000001',
      name: 'Saat Workflow Gagal',
      type: 'n8n-nodes-base.errorTrigger',
      typeVersion: 1,
      position: [0, 0],
      parameters: {},
    },
    {
      id: 'c0e7a1b0-0002-4e11-9a01-000000000002',
      name: 'Catat Error',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [240, 0],
      parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: src('catat-error.js') },
    },
    {
      id: 'c0e7a1b0-0003-4e11-9a01-000000000003',
      name: 'Tulis Log Error',
      type: 'n8n-nodes-base.readWriteFile',
      typeVersion: 1,
      position: [480, 0],
      retryOnFail: true,
      maxTries: 3,
      waitBetweenTries: 5000,
      parameters: { operation: 'write', fileName: FILE_AUDIT, dataPropertyName: 'data', options: { append: true } },
    },
    {
      id: 'c0e7a1b0-0004-4e11-9a01-000000000004',
      name: 'Catatan',
      type: 'n8n-nodes-base.stickyNote',
      typeVersion: 1,
      position: [-20, -220],
      parameters: {
        width: 720,
        height: 180,
        content: `## Penanganan Error (Audit)\nDipakai sebagai **Error Workflow** oleh workflow lain (Settings > Error Workflow). Setiap eksekusi yang gagal dicatat satu baris JSON ke \`${FILE_AUDIT}\`.\n\nKode sumber: \`workflows/penanganan-error/\`.`,
      },
    },
  ],
  connections: {
    'Saat Workflow Gagal': { main: [[{ node: 'Catat Error', type: 'main', index: 0 }]] },
    'Catat Error': { main: [[{ node: 'Tulis Log Error', type: 'main', index: 0 }]] },
  },
  settings: {
    executionOrder: 'v1',
    timezone: 'Asia/Jakarta',
    saveDataErrorExecution: 'all',
    saveDataSuccessExecution: 'all',
    saveManualExecutions: true,
    callerPolicy: 'workflowsFromSameOwner',
  },
  pinData: {},
  active: false,
};

const out = path.join(__dirname, 'penanganan-error.workflow.json');
const isi = JSON.stringify(workflow, null, 2);

// --check: gagal bila JSON belum sinkron dengan src/
if (process.argv.includes('--check')) {
  const lama = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (lama !== isi) {
    console.error(`TIDAK SINKRON: ${path.relative(process.cwd(), out)}. Jalankan \`node build.js\` lalu commit.`);
    process.exit(1);
  }
  console.log('Sinkron:', out);
} else {
  fs.writeFileSync(out, isi);
  console.log('Workflow ditulis:', out);
}
