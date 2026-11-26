h2('Highlight Kinerja');
{
  const hl = [];
  const penuh = [...slaKatSR, ...slaKatINC].filter((x) => x.sla && x.sla.pct >= 99.995).map((x) => x.label);
  if (S.slaSR && S.slaSR.pct >= CONFIG.targetSlaItsm)
    hl.push(`SLA Service Request mencapai **${fmtPct(S.slaSR.pct)}**.`);
  if (S.slaINC && S.slaINC.pct >= CONFIG.targetSlaItsm) hl.push(`SLA Incident mencapai **${fmtPct(S.slaINC.pct)}**.`);
  if (penuh.length) hl.push(`Layanan/kategori dengan capaian SLA **100%**: ${penuh.join(', ')}.`);
  if (socM.length)
    hl.push(
      `Event SOC yang telah closed/resolved sebanyak **${fmtNum(socClosed)}** dari ${fmtNum(socM.length)} event (**${fmtPct(socSlaPct)}**).`,
    );
  if (hl.length) para(hl.join(' '));
  else kosong();
}
