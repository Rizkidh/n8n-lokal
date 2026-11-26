h2(`Top 3 Trouble Ticket Pusdalyan bulan ${rentang}`);
{
  const d = tigaBulanTop(incOps, isPusdalyan, (r) => r['OpCat 2'], 3);
  topTigaBulan('', d, 'Trouble Ticket Pusdalyan');
  keterangan();
  if (d.rows.length)
    para(
      `Pada bulan ${periode}, jumlah trouble ticket Pusdalyan sejumlah **${fmtNum(d.totalBulanIni)} tiket** dengan jumlah gangguan terbanyak pada perangkat **${d.rows[0].label}** yaitu sebesar **${fmtNum(d.rows[0].values[2])} tiket** (**${fmtPct(pctOf(d.rows[0].values[2], d.totalBulanIni))}** dari total gangguan).`,
    );
  else kosong();
  const pus = incM.filter(isPusdalyan);
  for (const perangkat of ['PIDS', 'CCTV', 'Wifi']) {
    h3(`${perangkat === 'Wifi' ? 'Gangguan' : 'Top 3 Gangguan'} ${perangkat} on Train`);
    const rows = pus.filter((r) => normKey(r['OpCat 2']) === normKey(perangkat));
    const top = countBy(rows, (r) => r['OpCat 3']).slice(0, 3);
    if (!top.length) {
      placeholderChart(`Gangguan ${perangkat} on Train`);
      kosong();
      continue;
    }
    image(
      chartBar(
        `Gangguan ${perangkat} on Train`,
        top.map((t) => t.label),
        [{ name: bulanIni, values: top.map((t) => t.count) }],
      ),
      520,
    );
    keterangan();
    newList();
    numbered(
      `Pada bulan ${periode}, gangguan ${perangkat} on Train tertinggi adalah kategori ${top[0].label} dengan jumlah **${fmtNum(top[0].count)} tiket** (**${fmtPct(pctOf(top[0].count, rows.length))}** dari total tiket ${perangkat});`,
    );
    const daerah = countBy(rows, (r) => r['Site Group'])[0];
    if (daerah)
      numbered(
        `Daerah yang sering mengalami gangguan ${perangkat} adalah ${daerah.label} dengan total **${fmtNum(daerah.count)} tiket**;`,
      );
    const peny = countBy(rows, (r) => r.Penyebab)
      .filter((x) => x.label.length > 3)
      .slice(0, 3)
      .map((x) => potong(x.label, 120));
    const perb = countBy(rows, (r) => r.Perbaikan)
      .filter((x) => x.label.length > 3)
      .slice(0, 3)
      .map((x) => potong(x.label, 120));
    if (peny.length) numbered(`Penyebab dominan: ${peny.join('; ')};`);
    if (perb.length) numbered(`Perbaikan yang dilakukan: ${perb.join('; ')}.`);
  }
}
