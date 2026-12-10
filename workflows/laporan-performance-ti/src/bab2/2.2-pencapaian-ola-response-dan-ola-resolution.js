h2('Pencapaian OLA Response dan OLA Resolution');
sumberData(
  `SR — ${sumberSla.wo}; Incident — ${sumberSla.inc}. Tier utama dari group_tier (jika ada), fallback ke kolom grup: ${CONFIG.kolomGrup.join(' / ')}.`,
);

const hasOpCat3 = (r) => !!str(r['OpCat 3']);
const groupTierOf = (r) => str(r.group_tier || r['group tier'] || r['Group Tier'] || r['Group_Tier']);
const olaGroupOf = (r) =>
  str(r['OLA Group'] || r['Assigned Group'] || r['Support Group'] || r['Assignee Group'] || r['AssignedGroup']);
const isTier1 = (r) => {
  const gt = groupTierOf(r);
  if (gt) return /tier\s*1/i.test(gt);
  return tierOf(r) === 'tier1';
};
const isTier2 = (r) => {
  const gt = groupTierOf(r);
  if (gt) return /tier\s*2/i.test(gt);
  return tierOf(r) === 'kp' || tierOf(r) === 'daerah';
};
const isItDaop = (r) => /\bit\s*daop\b/i.test(olaGroupOf(r));

// 2.2.1 OLA Response Tier 1
function renderOlaResponseTier1221() {
  h3('OLA Response Tier 1');
  const sr = slaOf(slaWoM.filter((r) => hasOpCat3(r) && isTier1(r)));
  const inc = slaOf(slaIncM.filter((r) => hasOpCat3(r) && isTier1(r)));
  pieSideBySide(
    { title: 'OLA TIER 1 - SERVICE REQUEST', sla: sr },
    { title: 'OLA TIER 1 - INCIDENT', sla: inc },
  );
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Response Tier 1** adalah **SR ${fmtPct(sr?.pct)}** (Met: ${fmtNum(sr?.met)}; Missed: ${fmtNum(sr?.miss)}) dan **Incident ${fmtPct(inc?.pct)}** (Met: ${fmtNum(inc?.met)}; Missed: ${fmtNum(inc?.miss)}).`,
  );
  sumberData(
    'Filter 2.2.1: bulan laporan + OpCat 3 terisi + Tier 1 (group_tier = Tier 1, fallback pola grup); baris MeasurementStatus; nilai Work Order ID/No. Incident; %OLA = Met/(Met+Missed).',
  );
}

// 2.2.2 OLA Resolution Tier 2 - Kantor Pusat
function renderOlaResolutionTier2Kp222() {
  h3('OLA Resolution Tier 2 - Kantor Pusat');
  const sr = slaOf(slaWoM.filter((r) => hasOpCat3(r) && tierOf(r) === 'kp'));
  const inc = slaOf(slaIncM.filter((r) => hasOpCat3(r) && tierOf(r) === 'kp'));
  pieSideBySide(
    { title: 'OLA TIER 2 KP - SERVICE REQUEST', sla: sr },
    { title: 'OLA TIER 2 KP - INCIDENT', sla: inc },
  );
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Resolution Tier 2 - Kantor Pusat** adalah **SR ${fmtPct(sr?.pct)}** (Met: ${fmtNum(sr?.met)}; Missed: ${fmtNum(sr?.miss)}) dan **Incident ${fmtPct(inc?.pct)}** (Met: ${fmtNum(inc?.met)}; Missed: ${fmtNum(inc?.miss)}).`,
  );
  sumberData(
    'Filter 2.2.2: bulan laporan + OpCat 3 terisi + tier Kantor Pusat; baris MeasurementStatus; nilai Work Order ID/No. Incident; %OLA = Met/(Met+Missed).',
  );
}

// 2.2.3 OLA Resolution Tier 2 - Daerah (khusus IT Daop)
function renderOlaResolutionTier2Daerah223() {
  h3('OLA Resolution Tier 2 - Daerah');
  const sr = slaOf(slaWoM.filter((r) => hasOpCat3(r) && isTier2(r) && isItDaop(r)));
  const inc = slaOf(slaIncM.filter((r) => hasOpCat3(r) && isTier2(r) && isItDaop(r)));
  pieSideBySide(
    { title: 'OLA TIER 2 DAERAH (IT DAOP) - SERVICE REQUEST', sla: sr },
    { title: 'OLA TIER 2 DAERAH (IT DAOP) - INCIDENT', sla: inc },
  );
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Resolution Tier 2 - Daerah (IT Daop)** adalah **SR ${fmtPct(sr?.pct)}** (Met: ${fmtNum(sr?.met)}; Missed: ${fmtNum(sr?.miss)}) dan **Incident ${fmtPct(inc?.pct)}** (Met: ${fmtNum(inc?.met)}; Missed: ${fmtNum(inc?.miss)}).`,
  );
  sumberData(
    'Filter 2.2.3: bulan laporan + OpCat 3 terisi + Tier 2 (group_tier = Tier 2, fallback klasifikasi tier) + OLA Group mengandung "IT Daop"; baris MeasurementStatus; nilai Work Order ID/No. Incident; %OLA = Met/(Met+Missed).',
  );
}

function renderOlaResolutionTier3224() {
  h3('OLA Resolution Tier 3');
  const isTier3 = (r) => {
    const gt = groupTierOf(r);
    if (gt) return /tier\s*3/i.test(gt);
    return tierOf(r) === 'tier3';
  };
  const sr = slaOf(slaWoM.filter((r) => hasOpCat3(r) && isTier3(r)));
  const inc = slaOf(slaIncM.filter((r) => hasOpCat3(r) && isTier3(r)));
  pieSideBySide(
    { title: 'OLA TIER 3 - SERVICE REQUEST', sla: sr },
    { title: 'OLA TIER 3 - INCIDENT', sla: inc },
  );
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Resolution Tier 3** adalah **SR ${fmtPct(sr?.pct)}** (Met: ${fmtNum(sr?.met)}; Missed: ${fmtNum(sr?.miss)}) dan **Incident ${fmtPct(inc?.pct)}** (Met: ${fmtNum(inc?.met)}; Missed: ${fmtNum(inc?.miss)}).`,
  );
  sumberData(
    'Filter 2.2.4: bulan laporan + OpCat 3 terisi + Tier 3 (group_tier = Tier 3, fallback klasifikasi tier); baris MeasurementStatus; nilai Work Order ID/No. Incident; %OLA = Met/(Met+Missed).',
  );
}

renderOlaResponseTier1221();
renderOlaResolutionTier2Kp222();
renderOlaResolutionTier2Daerah223();
renderOlaResolutionTier3224();
