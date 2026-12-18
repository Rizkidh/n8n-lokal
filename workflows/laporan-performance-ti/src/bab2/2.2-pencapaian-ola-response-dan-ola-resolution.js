h2('Pencapaian OLA Response dan OLA Resolution');
sumberData(
  `SR — file OLA_Work_Order (${fmtNum(olaWoFile.length)} baris); Incident — file OLA_Incident (${fmtNum(olaIncFile.length)} baris). Tier dari kolom Group Tier, jenis OLA dari kolom GoalCategoryChar, dedup per kolom Duplicate Check.`,
);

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
  sumberData(
    `Filter 2.2.1: file OLA_Work_Order / OLA_Incident (${fmtNum(olaWoFile.length)} / ${fmtNum(olaIncFile.length)} baris); bulan laporan + Group Tier = Tier 1 + GoalCategoryChar = Work Order Response / Incident Response Time; dedup per Duplicate Check (ada Met dan Missed: Missed dihapus; semua Met: disisakan satu); pivot MeasurementStatus; %OLA = Met/(Met+Missed).`,
  );
}

// 2.2.2 OLA Resolution Tier 2 - Kantor Pusat
function renderOlaResolutionTier2Kp222() {
  h3('OLA Resolution Tier 2 - Kantor Pusat');
  const opsi = { tier: OLA_FILE.tier2, grupKecuali: OLA_FILE.bukanItOperation };
  const sr = olaFileOf(olaWoFile, { ...opsi, goal: OLA_FILE.goalResolution.wo });
  const inc = olaFileOf(olaIncFile, { ...opsi, goal: OLA_FILE.goalResolution.inc });
  pieSideBySide({ title: 'OLA TIER 2 KP - SERVICE REQUEST', sla: sr }, { title: 'OLA TIER 2 KP - INCIDENT', sla: inc });
  keterangan();
  para(
    `Pada bulan ${periode} capaian **OLA Resolution Tier 2 - Kantor Pusat** adalah **SR ${fmtPct(sr?.pct)}** (Met: ${fmtNum(sr?.met)}; Missed: ${fmtNum(sr?.miss)}) dan **Incident ${fmtPct(inc?.pct)}** (Met: ${fmtNum(inc?.met)}; Missed: ${fmtNum(inc?.miss)}).`,
  );
  sumberData(
    `Filter 2.2.2: file OLA_Work_Order / OLA_Incident; bulan laporan + Group Tier = Tier 2 + GoalCategoryChar = Work Order Resolution / Incident Resolution Time + OLA Group = unit IT Operation (selain Daop, Divre, Balai Yasa, LRT, Service Desk, IT Development); dedup per Duplicate Check (ada Met dan Missed: Missed dihapus; semua Met: disisakan satu); pivot MeasurementStatus; %OLA = Met/(Met+Missed).`,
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
  sumberData(
    `Filter 2.2.3: file OLA_Work_Order / OLA_Incident; bulan laporan + Group Tier = Tier 2 + GoalCategoryChar = Work Order Resolution / Incident Resolution Time + OLA Group = Daop / Divre / Balai Yasa / LRT; dedup per Duplicate Check (ada Met dan Missed: Missed dihapus; semua Met: disisakan satu); pivot MeasurementStatus; %OLA = Met/(Met+Missed).`,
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
  sumberData(
    `Filter 2.2.4: file OLA_Work_Order / OLA_Incident; bulan laporan + Group Tier = Tier 3 + GoalCategoryChar = Work Order Resolution / Incident Resolution Time; dedup per Duplicate Check (ada Met dan Missed: Missed dihapus; semua Met: disisakan satu); pivot MeasurementStatus; %OLA = Met/(Met+Missed).`,
  );
}

renderOlaResponseTier1221();
renderOlaResolutionTier2Kp222();
renderOlaResolutionTier2Daerah223();
renderOlaResolutionTier3224();
