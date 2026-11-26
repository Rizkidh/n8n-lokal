h2('Pencapaian SLA Layanan TI');
pieSideBySide({ title: 'SLA - SERVICE REQUEST', sla: S.slaSR }, { title: 'SLA - INCIDENT', sla: S.slaINC });
keterangan();
para(
  S.slaSR || S.slaINC
    ? `Pada bulan ${periode} **SLA Service Request** tercapai **${fmtPct(S.slaSR?.pct)}** dan **SLA Incident** tercapai **${fmtPct(S.slaINC?.pct)}** dari total seluruh layanan TI.`
    : CONFIG.kosong,
);
// Rumus 2.1: jumlah tiket per MeasurementStatus (Met/Missed), event SOC dikecualikan
sumberData(`SR — ${sumberSla.wo}; Incident — ${sumberSla.inc}. SLA = Met / (Met + Missed).`);
