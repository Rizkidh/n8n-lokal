h2('Detail SLA Kategori Layanan TI');
sumberData(
  `SR — ${sumberSla.wo}; Incident — ${sumberSla.inc}. SLA = Met / (Met + Missed) per jenis layanan / kategori (OpCat 1); Jumlah Tiket termasuk tiket Detached/tanpa status yang tidak masuk rumus SLA.`,
);

// %SLA per OpCat 1, urut nama kategori
function slaPerKategoriLocal(rows) {
  return countBy(rows, (r) => r['OpCat 1'])
    .map((c) => ({ label: c.label, sla: slaOf(rows.filter((r) => normKey(r['OpCat 1']) === c.key)) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

// Baris tabel: kategori, jumlah tiket, %SLA
function rowsSlaKategori(items) {
  return items.map((x) => [x.label, fmtNum(x.sla ? x.sla.total : 0), x.sla ? fmtDec(x.sla.pct) : '-']);
}

// 2.4.1 SLA Service Request
function renderSlaServiceRequest241() {
  h3('SLA Service Request');
  const SLA_241 = slaPerKategoriLocal(slaWoM);
  if (SLA_241.length)
    table(['Layanan TI', 'Jumlah Tiket', '% SLA'], rowsSlaKategori(SLA_241), { widths: [5, 1.5, 1.5] });
  else tableKosong(['Layanan TI', 'Jumlah Tiket', '% SLA'], []);
}

// 2.4.2 SLA Incident
function renderSlaIncident242() {
  h3('SLA Incident');
  const SLA_242 = slaPerKategoriLocal(slaIncM);
  if (SLA_242.length)
    table(['Kategori Insiden', 'Jumlah Tiket', '% SLA'], rowsSlaKategori(SLA_242), { widths: [5, 1.5, 1.5] });
  else tableKosong(['Kategori Insiden', 'Jumlah Tiket', '% SLA'], []);
}

renderSlaServiceRequest241();
renderSlaIncident242();
