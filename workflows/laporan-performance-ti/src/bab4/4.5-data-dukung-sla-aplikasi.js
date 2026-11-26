h2('Data Dukung SLA Aplikasi');
h3('SLA Aplikasi');
tabelBulanProgram(99);
h3('Data Dukung SLA Resolution Aplikasi');
{
  const app = incM.filter(isApp);
  const per = countBy(app, (r) => r.Aplikasi).map((a) => {
    const rows = app.filter((r) => normKey(r.Aplikasi) === a.key);
    const sla = slaOf(rows);
    return [
      a.label,
      fmtNum(a.count),
      fmtNum(rows.reduce((s, r) => s + (durasiMenit(r['Submit Date'], r['Resolved Date']) || 0), 0)),
      sla ? fmtPct(sla.pct) : '-',
    ];
  });
  if (per.length)
    table(['Aplikasi', 'Jumlah Gangguan', 'Total Durasi (Menit)', 'SLA Resolution'], per, {
      widths: [4, 1.3, 1.5, 1.3],
    });
  else kosong();
}
h3('Data Lampiran SLA Aplikasi');
{
  const app = incM.filter(isApp);
  if (app.length)
    table(
      [
        'No',
        'Waktu Kejadian',
        'Waktu Selesai',
        'Durasi (Menit)',
        'Nomor Tiket',
        'Gangguan',
        'Perbaikan dan Pencegahan',
        'Severity',
        'Aplikasi',
        'Status',
      ],
      app.map((r, i) => [
        String(i + 1),
        fmtTgl(r['Submit Date']),
        fmtTgl(r['Resolved Date']),
        fmtNum(durasiMenit(r['Submit Date'], r['Resolved Date'])),
        r._id,
        potong(`${str(r.Summary)}${str(r.Penyebab) ? `\nPenyebab: ${str(r.Penyebab)}` : ''}`, 220),
        potong(
          [
            str(r.Perbaikan) && `Perbaikan: ${str(r.Perbaikan)}`,
            str(r.Pencegahan) && `Pencegahan: ${str(r.Pencegahan)}`,
          ]
            .filter(Boolean)
            .join('\n'),
          220,
        ),
        str(r.Priority),
        str(r.Aplikasi),
        str(r.Status),
      ]),
      {
        widths: [0.4, 1.2, 1.2, 0.8, 1.5, 2.4, 2.4, 0.8, 1.4, 0.9],
        fontSize: 14,
        align: ['center', 'center', 'center', 'center', 'left', 'left', 'left', 'center', 'left', 'center'],
      },
    );
  else kosong();
}
