h2('Pencapaian OLA Response dan OLA Resolution');
sumberData(
  `SR — ${sumberSla.wo}; Incident — ${sumberSla.inc}. Tier ditentukan dari kolom grup: ${CONFIG.kolomGrup.join(' / ')}.`,
);
// Rumus 2.2: Met/Missed per tier. Tier dari grup tiket (CONFIG.kolomGrup + CONFIG.tier):
// Tier 1 = Service Desk, Tier 2 KP = unit Kantor Pusat, Tier 2 Daerah = Daop/Divre/Balai Yasa/LRT, Tier 3.
for (const [judul, kode, tier] of [
  ['OLA Response Tier 1', 'OLA TIER 1', 'tier1'],
  ['OLA Resolution Tier 2 - Kantor Pusat', 'OLA TIER 2 KP', 'kp'],
  ['OLA Resolution Tier 2 - Daerah', 'OLA TIER 2 DAERAH', 'daerah'],
  ['OLA Resolution Tier 3', 'OLA TIER 3', 'tier3'],
]) {
  h3(judul);
  const o = OLA[tier];
  pieSideBySide(
    { title: `${kode} - SERVICE REQUEST`, sla: o.sr, warna: '#5B9BD5' },
    { title: `${kode} - INCIDENT`, sla: o.inc, warna: '#5B9BD5' },
  );
  keterangan();
  para(
    `Pada bulan ${periode} **${judul} Service Request** tercapai **${o.sr ? fmtPct(o.sr.pct) : '…%'}** dan **${judul} Incident** tercapai **${o.inc ? fmtPct(o.inc.pct) : '…%'}** dari total seluruh layanan TI.`,
  );
}
