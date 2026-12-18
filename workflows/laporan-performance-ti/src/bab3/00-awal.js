h1('IT Operation & Security Performance');
para(
  `Laporan IT Operation & Security Performance merupakan suatu bentuk monitoring dan evaluasi pengelolaan layanan operasional TI di unit Teknologi Informasi. Penyusunan laporan ini bertujuan untuk mengukur kinerja infrastruktur maupun layanan TI secara operasional. Berikut laporan performance layanan TI bulan ${periode}.`,
);

// Target SLA per layanan (3.1)
const SLA_OPS = [
  [
    'Pencapaian SLA Jaringan',
    [
      ['Jaringan', 99],
      ['Jaringan Intranet', 99],
      ['Jaringan Internet', 99],
    ],
  ],
  [
    'Pencapaian SLA SOC & End Point Security',
    [
      ['SOC', 99],
      ['End Point Security', 97],
    ],
  ],
  ['Pencapaian SLA Response & Recovery Rate Insiden Siber TI', [['Response & Recovery Rate Insiden Siber TI', 99.5]]],
  ['Pencapaian SLA Infrastruktur DCA', [['Infrastruktur DC', 99]]],
  [
    'Pencapaian SLA Aplikasi',
    [
      ['Aplikasi', 99],
      ['Aplikasi Core', 99],
      ['Aplikasi Non Core', 99],
    ],
  ],
  ['Pencapaian SLA Database', [['Database', 99]]],
  [
    'Pencapaian SLA Service Desk',
    [
      ['Service Desk - Incident', 98.5],
      ['Service Desk - SRM', 98.5],
    ],
  ],
  ['Pencapaian SLA Pendataan dan Penataan Aset', [['Pendataan & Penataan Aset', 100]]],
  [
    'Pencapaian SLA End User Support',
    [
      ['End User Support - Incident', 98.5],
      ['End User Support - SRM', 98.5],
    ],
  ],
];
const REALISASI = {
  Jaringan: SLA_JARINGAN.jaringan,
  'Jaringan Intranet': SLA_JARINGAN.intranet,
  'Jaringan Internet': SLA_JARINGAN.internet,
  'End Point Security': slaEndPoint,
  'Response & Recovery Rate Insiden Siber TI': socSlaPct,
};

// Sub-bab tren tiket per bulan dan top kategori
function trenSection(jenis, rowsAll, rowsM, katCur, label) {
  h3(`Tren Tiket ${jenis}`);
  const total = bulanTren.map((p) => rowsAll.filter((r) => inMonth(r, p)).length);
  if (rowsM.length)
    image(
      chartLine(
        `Tren Tiket ${jenis}`,
        bulanTren.map((p) => BULAN_PENDEK[p.m - 1]),
        [{ name: `Jumlah Tiket ${jenis}`, values: total.map((v) => v || null), color: '#262626' }],
      ),
    );
  else placeholderChart(`Tren Tiket ${jenis}`);
  keterangan();
  if (rowsM.length) {
    para(
      `Pada bulan ${periode} tiket ${label} berjumlah **${fmtNum(rowsM.length)}** tiket. Hal ini didominasi dari tiket:`,
    );
    katCur
      .slice(0, 5)
      .forEach((c) =>
        bullet(`${c.label} sebanyak **${fmtNum(c.count)}** Tiket **(${fmtPct(pctOf(c.count, rowsM.length))})**;`),
      );
  } else kosong();

  h3(`Tren Data Top 5 Tiket ${jenis} Per Bulan`);
  const top5 = katCur.slice(0, 5);
  if (top5.length) {
    image(
      chartLine(
        `Top 5 Tiket ${jenis}`,
        bulanTren.map((p) => BULAN_PENDEK[p.m - 1]),
        top5.map((c) => ({
          name: c.label,
          values: bulanTren.map(
            (p) =>
              countIn(
                rowsAll.filter((r) => inMonth(r, p)),
                (r) => r['OpCat 1'],
                c.key,
              ) || null,
          ),
        })),
      ),
    );
    keterangan('Kesimpulan:');
    newList();
    top5.forEach((c) => {
      const sub = countBy(
        rowsM.filter((r) => normKey(r['OpCat 1']) === c.key),
        (r) => r['OpCat 3'],
      ).slice(0, 3);
      numbered(`Top 3 ${c.label} yang sering terjadi dari total **${fmtNum(c.count)}** tiket adalah:`);
      sub.forEach((s) =>
        bullet(`${s.label} sebanyak **${fmtNum(s.count)}** Tiket (**${fmtPct(pctOf(s.count, c.count))}**);`, 1),
      );
    });
  } else placeholderChart(`Top 5 Tiket ${jenis}`);
}

// Grafik dan tabel top-N 3 bulan terakhir
function topTigaBulan(judul, data, chartTitle) {
  if (data.rows.length) {
    image(
      chartBar(
        chartTitle,
        data.kategori,
        data.rows.map((r) => ({ name: r.label, values: r.values })),
        { legend: true },
      ),
    );
    table(
      ['Jenis', ...data.kategori],
      data.rows.map((r) => [r.label, ...r.values.map(fmtNum)]),
      { widths: [4, ...data.kategori.map(() => 1.2)] },
    );
  } else {
    placeholderChart(chartTitle);
    tableKosong(['Jenis', ...data.kategori], [], { widths: [4, ...data.kategori.map(() => 1.2)] });
  }
}

// Sub-bab top-5 gangguan satu kategori
function sectionTopSederhana(judul, filterFn, chartTitle, getter = (r) => r['OpCat 3']) {
  h2(judul);
  const d = tigaBulanTop(incOps, filterFn, getter);
  topTigaBulan('', d, chartTitle);
  keterangan(d.rows.length ? 'Keterangan:' : 'Keterangan:');
  if (d.rows.length) {
    newList();
    const totals = tigaBulan.map((p) => incOps.filter((r) => inMonth(r, p) && filterFn(r)).length || null);
    const iMax = totals.indexOf(Math.max(...totals.filter((v) => v !== null)));
    numbered(
      `Selama periode ${rentang} jumlah tiket tertinggi terjadi di bulan ${BULAN[tigaBulan[iMax].m - 1]} yaitu **${fmtNum(totals[iMax])}** tiket;`,
    );
    numbered(
      `Pada bulan ${periode}, gangguan tertinggi yaitu ${d.rows[0].label} sebesar **${fmtPct(pctOf(d.rows[0].values[2], d.totalBulanIni))}** (${fmtNum(d.rows[0].values[2])} tiket dari ${fmtNum(d.totalBulanIni)} tiket).`,
    );
  } else kosong();
  return d;
}
