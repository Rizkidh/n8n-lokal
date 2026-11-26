h2('Data Dukung SLA Response & Recovery Rate Insiden Siber TI');
tabelBulanProgram(99.5, socSlaPct);
h3('Detail Tiket');
{
  const sev = socM.filter((r) => /critical/i.test(str(r.Priority))).length;
  const mit = socM.filter(
    (r) => /not mitigated/i.test(str(r['OpCat 3'])) && !/closed|resolved/i.test(str(r.Status)),
  ).length;
  if (socM.length)
    table(
      ['Bulan', 'Closed', 'Severe', 'In Mitigation', 'Total', 'SLA (%)'],
      [[bulanIni, fmtNum(socClosed), fmtNum(sev), fmtNum(mit), fmtNum(socM.length), fmtPct(socSlaPct)]],
      { widths: [1.5, 1.2, 1.2, 1.2, 1.2, 1.2] },
    );
  else tableKosong(['Bulan', 'Closed', 'Severe', 'In Mitigation', 'Total', 'SLA (%)'], [bulanIni]);
}
h3('Event Summary');
{
  if (socM.length) {
    const katSoc = countBy(socM, (r) => r['OpCat 3']);
    table(
      ['Kategori Event SOC', 'Jumlah', '%'],
      [
        ...katSoc.map((k) => [k.label, fmtNum(k.count), fmtPct(pctOf(k.count, socM.length))]),
        ['TOTAL', fmtNum(socM.length), '100,00%'],
      ],
      { widths: [4, 1.5, 1.5], boldLast: true },
    );
    const eksternal = socM.filter((r) => /ekstern|extern/i.test(str(r['OpCat 3']) + str(r._note?.cat)));
    const internal = socM.filter((r) => /intern/i.test(str(r['OpCat 3']) + str(r._note?.cat)));
    for (const [nama, rows] of [
      ['Eksternal', eksternal],
      ['Internal', internal],
    ]) {
      const top = countBy(rows, (r) => r._note?.ev).slice(0, 5);
      if (top.length)
        image(
          chartBar(
            `Top 5 Insiden ${nama} Berdasarkan Event`,
            top.map((t) => t.label),
            [{ name: nama, values: top.map((t) => t.count), color: '#E36C09' }],
            { horizontal: true },
          ),
        );
    }
  } else {
    placeholderChart('Event Summary');
  }
}
h3('Event Summary Gabungan');
kosong('Data event summary gabungan (dashboard SOC) belum tersedia — sisipkan dari dashboard SOC.');
