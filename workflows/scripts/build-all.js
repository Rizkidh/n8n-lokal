// Menjalankan build.js setiap workflow di workflows/<nama>/ (node scripts/build-all.js [--check]).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const args = process.argv.includes('--check') ? ['--check'] : [];

const folders = fs
  .readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !['node_modules', 'scripts'].includes(d.name))
  .map((d) => d.name)
  .filter((n) => fs.existsSync(path.join(ROOT, n, 'build.js')));

let gagal = 0;
for (const nama of folders) {
  try {
    execFileSync(process.execPath, ['build.js', ...args], { cwd: path.join(ROOT, nama), stdio: 'inherit' });
  } catch {
    gagal++;
  }
}
if (!folders.length) console.log('Tidak ada workflow dengan build.js.');
if (gagal) {
  console.error(`${gagal} workflow gagal.`);
  process.exit(1);
}
