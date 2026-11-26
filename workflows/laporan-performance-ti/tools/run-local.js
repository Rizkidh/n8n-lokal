// Menjalankan rantai Code node dari laporan-performance-ti.workflow.json secara lokal
// (tanpa n8n) untuk menguji perubahan sebelum diimpor.
//
// Persiapan (sekali):  cd workflows && npm ci
// Pemakaian:           node tools/run-local.js <output.docx> <file1.xlsx> [file2.xlsx ...]
// Simulasi jadwal:     TRIGGER_DATE=2026-12-01 node tools/run-local.js ...   (-> laporan bulan sebelumnya)
// (Cara lama dengan DEPS=<folder-deps> tetap didukung.)
const fs = require('fs');
const { jalankanRantai } = require('./jalankan-rantai');

const [out, ...xlsx] = process.argv.slice(2);
if (!out || !xlsx.length) {
  console.error('Pemakaian: node tools/run-local.js <output.docx> <file.xlsx...>');
  process.exit(1);
}

jalankanRantai({
  xlsx,
  triggerDate: process.env.TRIGGER_DATE,
  log: (name, ms, mb) => console.log(`${name.padEnd(46)} ${String(ms).padStart(6)} ms  ${mb.toFixed(2)} MB json`),
})
  .then(({ docx, hasil }) => {
    fs.writeFileSync(out, docx);
    console.log(JSON.stringify(hasil, null, 1));
    console.log('Ditulis:', out);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
