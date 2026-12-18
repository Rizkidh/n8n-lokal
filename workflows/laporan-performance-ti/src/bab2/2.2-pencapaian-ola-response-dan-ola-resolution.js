h2('Pencapaian OLA Response dan OLA Resolution');

// 2.2.1 OLA Response Tier 1
function renderOlaResponseTier1221() {
  h3('OLA Response Tier 1');
  const sr = olaFileOf(olaWoFile, { tier: OLA_FILE.tier1, goal: OLA_FILE.goalResponse.wo });
  const inc = olaFileOf(olaIncFile, { tier: OLA_FILE.tier1, goal: OLA_FILE.goalResponse.inc });
  pieSideBySide({ title: 'OLA TIER 1 - SERVICE REQUEST', sla: sr }, { title: 'OLA TIER 1 - INCIDENT', sla: inc });
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Response Tier 1** adalah **SR ${fmtPct(sr?.pct)}** (Met: ${fmtNum(sr?.met)}; Missed: ${fmtNum(sr?.miss)}) dan **Incident ${fmtPct(inc?.pct)}** (Met: ${fmtNum(inc?.met)}; Missed: ${fmtNum(inc?.miss)}).`,
  );
}

// 2.2.2 OLA Resolution Tier 2 - Kantor Pusat
function renderOlaResolutionTier2Kp222() {
  h3('OLA Resolution Tier 2 - Kantor Pusat');
  const tier = OLA_FILE.tier2;
  const grup = OLA_FILE.grupKp;
  const sr = olaFileOf(olaWoFile, { tier, grupHanya: grup.wo, goal: OLA_FILE.goalResolution.wo });
  const inc = olaFileOf(olaIncFile, { tier, grupHanya: grup.inc, goal: OLA_FILE.goalResolution.inc });
  pieSideBySide({ title: 'OLA TIER 2 KP - SERVICE REQUEST', sla: sr }, { title: 'OLA TIER 2 KP - INCIDENT', sla: inc });
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Resolution Tier 2 - Kantor Pusat** adalah **SR ${fmtPct(sr?.pct)}** (Met: ${fmtNum(sr?.met)}; Missed: ${fmtNum(sr?.miss)}) dan **Incident ${fmtPct(inc?.pct)}** (Met: ${fmtNum(inc?.met)}; Missed: ${fmtNum(inc?.miss)}).`,
  );
}

// 2.2.3 OLA Resolution Tier 2 - Daerah
function renderOlaResolutionTier2Daerah223() {
  h3('OLA Resolution Tier 2 - Daerah');
  const opsi = { tier: OLA_FILE.tier2, grupHanya: OLA_FILE.daerah };
  const sr = olaFileOf(olaWoFile, { ...opsi, goal: OLA_FILE.goalResolution.wo });
  const inc = olaFileOf(olaIncFile, { ...opsi, goal: OLA_FILE.goalResolution.inc });
  pieSideBySide(
    { title: 'OLA TIER 2 DAERAH - SERVICE REQUEST', sla: sr },
    { title: 'OLA TIER 2 DAERAH - INCIDENT', sla: inc },
  );
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Resolution Tier 2 - Daerah** adalah **SR ${fmtPct(sr?.pct)}** (Met: ${fmtNum(sr?.met)}; Missed: ${fmtNum(sr?.miss)}) dan **Incident ${fmtPct(inc?.pct)}** (Met: ${fmtNum(inc?.met)}; Missed: ${fmtNum(inc?.miss)}).`,
  );
}

// 2.2.4 OLA Resolution Tier 3
function renderOlaResolutionTier3224() {
  h3('OLA Resolution Tier 3');
  const sr = olaFileOf(olaWoFile, { tier: OLA_FILE.tier3, goal: OLA_FILE.goalResolution.wo });
  const inc = olaFileOf(olaIncFile, { tier: OLA_FILE.tier3, goal: OLA_FILE.goalResolution.inc });
  pieSideBySide({ title: 'OLA TIER 3 - SERVICE REQUEST', sla: sr }, { title: 'OLA TIER 3 - INCIDENT', sla: inc });
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Resolution Tier 3** adalah **SR ${fmtPct(sr?.pct)}** (Met: ${fmtNum(sr?.met)}; Missed: ${fmtNum(sr?.miss)}) dan **Incident ${fmtPct(inc?.pct)}** (Met: ${fmtNum(inc?.met)}; Missed: ${fmtNum(inc?.miss)}).`,
  );
}

renderOlaResponseTier1221();
renderOlaResolutionTier2Kp222();
renderOlaResolutionTier2Daerah223();
renderOlaResolutionTier3224();
