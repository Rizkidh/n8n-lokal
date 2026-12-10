h2('Pencapaian SLA Layanan TI');

//2.1 Pencapaian SLA Layanan TI
function renderSlaLayananTi21() {
  const SLA_21 = {
    sr: slaOf(slaWoM),
    inc: slaOf(slaIncM),
  };
  pieSideBySide({ title: 'SLA - SERVICE REQUEST', sla: SLA_21.sr }, { title: 'SLA - INCIDENT', sla: SLA_21.inc });
  keterangan();
  para(
    SLA_21.sr || SLA_21.inc
      ? `Pada bulan ${periode} **SLA Service Request** tercapai **${fmtPct(SLA_21.sr?.pct)}** dan **SLA Incident** tercapai **${fmtPct(SLA_21.inc?.pct)}** dari total seluruh layanan TI.`
      : CONFIG.kosong,
  );
  sumberData(
    `Filter 2.1: bulan laporan + dedup Incident ID/Work Order ID berdasarkan MeasurementStatus (pakai Met terakhir; jika tidak ada Met, pakai Missed terakhir). Rumus %SLA = Met / (Met + Missed). Service Request — ${sumberSla.wo}; Incident — ${sumberSla.inc}.`,
  );
}

renderSlaLayananTi21();
