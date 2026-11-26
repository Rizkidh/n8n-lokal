h2(`Top 5 Gangguan Jaringan bulan ${rentang}`);
{
  const d = tigaBulanTop(incOps, isNetwork, (r) => r['OpCat 3']);
  topTigaBulan('Jaringan', d, 'Top 5 Gangguan Network');
  const net = incM.filter(isNetwork);
  const lokasi = [
    ['SDWAN', /sd-?wan/i],
    ['Koneksi WIFI', /wifi/i],
    ['LAN', /\blan\b/i],
  ];
  const perLokasi = lokasi.map(([nama, re]) => ({
    nama,
    top: countBy(
      net.filter((r) => re.test(str(r['OpCat 3']))),
      (r) => r['Site Group'],
    ).slice(0, 5),
  }));
  const ket = perLokasi
    .filter((x) => x.top.length)
    .map(
      ({ nama, top }) =>
        `Lokasi gangguan ${nama} tertinggi pada ${periode} yaitu di ${top[0].label} sebanyak **${fmtNum(top[0].count)}** tiket;`,
    );
  // Keterangan ditulis sebelum sub-bab lokasi agar tetap ada walau sub-bab lokasi tanpa data dilewati
  keterangan();
  newList();
  if (d.rows.length)
    numbered(
      `Selama periode ${rentang}, gangguan jaringan tertinggi adalah ${d.rows[0].label} sebanyak **${fmtNum(d.rows[0].values[2])}** tiket pada bulan ${bulanIni};`,
    );
  ket.forEach((t) => numbered(t));
  if (!d.rows.length && !ket.length) kosong();
  for (const { nama, top } of perLokasi) {
    h3(`Top 5 Lokasi Gangguan ${nama}`);
    if (top.length)
      image(
        chartBar(
          `Gangguan ${nama}`,
          top.map((t) => t.label),
          [{ name: bulanIni, values: top.map((t) => t.count) }],
        ),
        520,
      );
    else placeholderChart(`Gangguan ${nama}`);
  }
}
