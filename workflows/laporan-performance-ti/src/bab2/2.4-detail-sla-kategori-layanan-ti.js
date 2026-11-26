h2('Detail SLA Kategori Layanan TI');
sumberData(
  `SR — ${sumberSla.wo}; Incident — ${sumberSla.inc}. SLA = Met / (Met + Missed) per jenis layanan / kategori (OpCat 1).`,
);
h3('SLA Service Request');
if (slaKatSR.length)
  table(
    ['Layanan TI', 'Jumlah Tiket', '% SLA'],
    slaKatSR.map((x) => [x.label, fmtNum(x.sla ? x.sla.met + x.sla.miss : 0), x.sla ? fmtDec(x.sla.pct) : '-']),
    { widths: [5, 1.5, 1.5] },
  );
else tableKosong(['Layanan TI', 'Jumlah Tiket', '% SLA'], []);
h3('SLA Incident');
if (slaKatINC.length)
  table(
    ['Kategori Insiden', 'Jumlah Tiket', '% SLA'],
    slaKatINC.map((x) => [x.label, fmtNum(x.sla ? x.sla.met + x.sla.miss : 0), x.sla ? fmtDec(x.sla.pct) : '-']),
    { widths: [5, 1.5, 1.5] },
  );
else tableKosong(['Kategori Insiden', 'Jumlah Tiket', '% SLA'], []);
