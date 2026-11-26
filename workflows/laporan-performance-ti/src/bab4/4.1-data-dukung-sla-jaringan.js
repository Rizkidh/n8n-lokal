h2('Data Dukung SLA Jaringan');
tabelBulanProgram(99, SLA_JARINGAN.jaringan);
h3('Data Dukung SLA Jaringan Intranet');
tabelBulanProgram(99, SLA_JARINGAN.intranet);
h3('Data Dukung SLA Jaringan Internet');
tabelBulanProgram(99, SLA_JARINGAN.internet);
h3('Perhitungan SLA per Jenis Layanan');
table(
  ['Jenis Layanan', 'Kelompok', 'Jumlah Gangguan', 'Durasi (Menit)', 'SLA'],
  slaLayanan.map((l) => [l.nama, l.kelompok, fmtNum(l.insiden), fmtNum(l.durasi), fmtPct(l.sla)]),
  { widths: [4, 1.3, 1.2, 1.2, 1.2], fontSize: 17, ada: SLA_JARINGAN.jaringan !== null },
);
para(
  `SLA layanan = (1 − durasi gangguan / ${fmtNum(CONFIG.menitSebulan)} menit) × 100. Availability Jaringan = rata-rata SLA ${slaLayanan.length} jenis layanan (**${fmtPct(SLA_JARINGAN.jaringan)}**); Intranet **${fmtPct(SLA_JARINGAN.intranet)}**, Internet **${fmtPct(SLA_JARINGAN.internet)}**.`,
);
h3('Data Dukung Gangguan Jaringan');
{
  const rows = insidenJaringan;
  if (rows.length)
    table(
      [
        'No',
        'Waktu Kejadian',
        'Waktu Selesai',
        'Durasi (Menit)',
        'Nomor Tiket',
        'Gangguan dan Dampak',
        'Perbaikan dan Pencegahan',
        'Severity',
        'Jenis Layanan',
        'Status',
      ],
      rows.map(({ r, layanan, durasi }, i) => [
        String(i + 1),
        fmtTgl(r['Submit Date']),
        fmtTgl(waktuSelesai(r)),
        fmtNum(durasi),
        r._id,
        potong(`${str(r.Summary)}${str(r.Penyebab) ? `\nDampak/Penyebab: ${str(r.Penyebab)}` : ''}`, 200),
        potong(
          [
            str(r.Perbaikan) && `Perbaikan: ${str(r.Perbaikan)}`,
            str(r.Pencegahan) && `Pencegahan: ${str(r.Pencegahan)}`,
          ]
            .filter(Boolean)
            .join('\n'),
          200,
        ),
        str(r.Priority),
        layanan.nama,
        str(r.Status),
      ]),
      {
        widths: [0.4, 1.2, 1.2, 0.8, 1.5, 2.4, 2.2, 0.8, 1.8, 0.8],
        fontSize: 14,
        align: ['center', 'center', 'center', 'center', 'left', 'left', 'left', 'center', 'left', 'center'],
      },
    );
  else
    table(
      ['No', 'Waktu Kejadian', 'Waktu Selesai', 'Durasi (Menit)', 'Nomor Tiket', 'Gangguan', 'Jenis Layanan', 'Status'],
      [['NIHIL', '', '', '', '', '', '', '']],
      { widths: [0.5, 1.4, 1.4, 0.9, 1.6, 2.6, 2, 0.9], ada: incM.length > 0 },
    );
}
h3('Network Capacity');
kosong();
h3('Utilization Network');
kosong();
