{
  const d = sectionTopSederhana(`Top 5 Gangguan Locotrack bulan ${rentang}`, isLocotrack, 'Gangguan Locotrack');
  const rows = incM.filter(isLocotrack);
  const peny = countBy(rows, (r) => r.Penyebab)[0];
  const perb = countBy(rows, (r) => r.Perbaikan)[0];
  if (d.rows.length && (peny || perb))
    para(`Penyebab dominan: ${peny ? peny.label : '-'}; perbaikan: ${perb ? perb.label : '-'}.`);
}
