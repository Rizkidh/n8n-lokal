// =============================================================================
// Node n8n : "Mapping Kolom Excel"
//
// Tujuan:
// - Menyamakan nama kolom lintas file export (alias -> kanonik)
// - Menjaga kolom asli tetap ada (tidak dihapus)
// - Menambahkan ringkasan mapping di meta.headerMapping untuk audit rumus
//
// Output tetap kompatibel dengan node Bab/Rakit Word.
// =============================================================================

const D = $input.first().json;

const ALIAS_UMUM = {
  'No. Incident': ['Incident ID', 'Incident Number', 'No Incident', 'Incident No', 'INC ID'],
  'Work Order ID': ['WO ID', 'Workorder ID', 'Work Order Number', 'WO Number'],
  MeasurementStatus: ['Measurement Status', 'Measure Status'],
  'Assigned Group': ['OLA Group', 'Support Group', 'Assignee Group', 'AssignedGroup'],
  'Site Group': ['SiteGroup', 'Site_Group'],
  'Completed by': ['Completed By', 'CompletedBy'],
  'Resolved By': ['ResolvedBy'],
  'OpCat 1': ['Operational Categorization Tier 1', 'OpCat1'],
  'OpCat 2': ['Operational Categorization Tier 2', 'OpCat2'],
  'OpCat 3': ['Operational Categorization Tier 3', 'OpCat3'],
  'ProCat 1': ['Product Categorization Tier 1', 'ProCat1'],
  'ProCat 2': ['Product Categorization Tier 2', 'ProCat2'],
  'ProCat 3': ['Product Categorization Tier 3', 'ProCat3'],
};

const toArr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v === null || v === undefined ? '' : String(v)).trim();
const hasVal = (v) => v !== null && v !== undefined && str(v) !== '';

function mapRow(row, aliasMap) {
  const out = { ...row };
  const applied = [];
  for (const [canon, aliases] of Object.entries(aliasMap)) {
    if (hasVal(out[canon])) continue;
    for (const a of aliases) {
      if (hasVal(out[a])) {
        out[canon] = out[a];
        applied.push({ from: a, to: canon });
        break;
      }
    }
  }
  return { row: out, applied };
}

function applyDerived(row, idCol) {
  const o = { ...row };
  if (!hasVal(o._id) && hasVal(o[idCol])) o._id = str(o[idCol]);
  if ((!o._y || !o._m) && hasVal(o['Submit Date'])) {
    const d = new Date(o['Submit Date']);
    if (!Number.isNaN(d.getTime())) {
      if (!o._y) o._y = d.getUTCFullYear();
      if (!o._m) o._m = d.getUTCMonth() + 1;
    }
  }
  return o;
}

function mapRows(rows, aliasMap, label, idCol = null) {
  const mapped = [];
  const hit = new Map();
  let missingId = 0;
  for (const r of toArr(rows)) {
    const { row, applied } = mapRow(r, aliasMap);
    const finalRow = idCol ? applyDerived(row, idCol) : row;
    mapped.push(finalRow);
    if (idCol && !hasVal(finalRow._id)) missingId++;
    for (const a of applied) {
      const k = `${a.from}=>${a.to}`;
      hit.set(k, (hit.get(k) || 0) + 1);
    }
  }
  const summary = [...hit.entries()].map(([k, n]) => ({ mapping: k, rows: n }));
  return { mapped, summary: { label, rows: mapped.length, missingId, applied: summary } };
}

const incOpsM = mapRows(D.incOps, ALIAS_UMUM, 'incOps', 'No. Incident');
const socM = mapRows(D.soc, ALIAS_UMUM, 'soc', 'No. Incident');
const woM = mapRows(D.wo, ALIAS_UMUM, 'wo', 'Work Order ID');
const slaIncM = mapRows(D.slaInc, ALIAS_UMUM, 'slaInc', 'No. Incident');
const slaWoM = mapRows(D.slaWo, ALIAS_UMUM, 'slaWo', 'Work Order ID');
const probM = mapRows(D.problem, ALIAS_UMUM, 'problem');

const invalid = [slaIncM.summary, slaWoM.summary].filter((x) => x.rows > 0 && x.missingId > 0);
if (invalid.length) {
  const det = invalid.map((x) => `${x.label}: ${x.missingId}/${x.rows} baris tanpa _id`).join(' | ');
  throw new Error(
    `Mapping kolom gagal: ada baris SLA tanpa _id setelah mapping. Cek alias header kolom ID. Detail: ${det}`,
  );
}

const headerMapping = {
  aliasMap: ALIAS_UMUM,
  ringkasan: [incOpsM.summary, socM.summary, woM.summary, slaIncM.summary, slaWoM.summary, probM.summary],
};

const meta = {
  ...(D.meta || {}),
  headerMapping,
  log: [...(D.meta?.log || []), 'Mapping Kolom Excel: alias kolom diterapkan (jika kolom kanonik kosong).'],
};

return [
  {
    json: {
      ...D,
      meta,
      incOps: incOpsM.mapped,
      soc: socM.mapped,
      wo: woM.mapped,
      slaInc: slaIncM.mapped,
      slaWo: slaWoM.mapped,
      problem: probM.mapped,
    },
  },
];
