// Membuat laporan secara lokal: [TRIGGER_DATE=YYYY-MM-DD] node tools/run-local.js <output.docx> <file.xlsx...>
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
