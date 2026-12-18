// Tes struktur semua workflow: JSON, koneksi, credential dan library Code node.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DOCKERFILE = path.join(ROOT, '..', 'config', 'runners', 'Dockerfile');

const workflowFiles = fs
  .readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !['node_modules', 'scripts', 'tests'].includes(d.name))
  .flatMap((d) =>
    fs
      .readdirSync(path.join(ROOT, d.name))
      .filter((f) => f.endsWith('.workflow.json'))
      .map((f) => path.join(ROOT, d.name, f)),
  );

const dockerfile = fs.readFileSync(DOCKERFILE, 'utf8');
const izinkan = (dockerfile.match(/^ARG IZINKAN=(.+)$/m)?.[1] || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
// Modul bawaan Node yang diizinkan di Code node
const BUILTIN_DIIZINKAN = ['crypto'];

// ID semua workflow di repo (untuk cek Error Workflow)
const idWorkflow = new Set(workflowFiles.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')).id));

test('ada minimal satu workflow', () => {
  assert.ok(workflowFiles.length > 0, 'Tidak ditemukan *.workflow.json');
});

for (const file of workflowFiles) {
  const rel = path.relative(ROOT, file);
  const wf = JSON.parse(fs.readFileSync(file, 'utf8'));
  const nama = new Set(wf.nodes.map((n) => n.name));

  test(`${rel}: memakai Error Workflow dan menyimpan data eksekusi untuk audit`, () => {
    const s = wf.settings || {};
    if (wf.nodes.some((n) => n.type === 'n8n-nodes-base.errorTrigger')) return;
    assert.ok(idWorkflow.has(s.errorWorkflow), `settings.errorWorkflow "${s.errorWorkflow}" tidak ada di repo`);
    assert.equal(s.saveDataErrorExecution, 'all');
    assert.equal(s.saveDataSuccessExecution, 'all');
  });

  test(`${rel}: punya id tetap dan nama`, () => {
    assert.match(wf.id || '', /^[A-Za-z0-9]{8,}$/, 'Field "id" wajib diisi (alfanumerik, min. 8 karakter)');
    assert.ok(wf.name, 'Field "name" wajib diisi');
  });

  test(`${rel}: nama node unik dan koneksi valid`, () => {
    assert.equal(nama.size, wf.nodes.length, 'Ada nama node ganda');
    for (const [dari, c] of Object.entries(wf.connections || {})) {
      assert.ok(nama.has(dari), `Koneksi dari node yang tidak ada: "${dari}"`);
      for (const cabang of c.main || []) {
        for (const l of cabang || [])
          assert.ok(nama.has(l.node), `"${dari}" terhubung ke node yang tidak ada: "${l.node}"`);
      }
    }
  });

  test(`${rel}: tidak membawa credential`, () => {
    for (const n of wf.nodes) assert.ok(!n.credentials, `Node "${n.name}" berisi credentials`);
  });

  test(`${rel}: setiap require() di Code node tersedia di image runner`, () => {
    for (const n of wf.nodes.filter((x) => x.type === 'n8n-nodes-base.code')) {
      const kode = n.parameters.jsCode || '';
      const modul = [...kode.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]);
      for (const m of modul) {
        assert.ok(
          izinkan.includes(m) || BUILTIN_DIIZINKAN.includes(m),
          `Node "${n.name}" memakai require('${m}') yang tidak ada di ARG IZINKAN (config/runners/Dockerfile)`,
        );
      }
    }
  });
}

test('versi library di package.json sama dengan yang dipasang di image runner', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const pnpmAdd = dockerfile.match(/pnpm add ([^\n]+)/)?.[1] || '';
  const diImage = Object.fromEntries(
    pnpmAdd
      .trim()
      .split(/\s+/)
      .map((s) => {
        const i = s.lastIndexOf('@');
        return [s.slice(0, i), s.slice(i + 1)];
      }),
  );
  for (const [lib, versi] of Object.entries(pkg.devDependencies || {})) {
    assert.equal(diImage[lib], versi, `${lib}: package.json ${versi} vs Dockerfile ${diImage[lib] ?? '(tidak ada)'}`);
  }
});
