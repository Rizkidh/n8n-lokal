h2(`Top 5 Gangguan Aplikasi bulan ${rentang}`);
{
  const d = tigaBulanTop(incOps, isApp, (r) => r.Aplikasi);
  topTigaBulan('Aplikasi', d, 'Top 5 Incident Aplikasi');
  keterangan(`Analisa Gangguan Aplikasi bulan ${periode}:`);
  if (d.rows.length) {
    const curApp = incM.filter(isApp);
    const ringkas = (rows, field) =>
      countBy(rows, (r) => r[field])
        .filter((x) => x.label.length > 3)
        .slice(0, 3)
        .map((x) => `• ${potong(x.label.replace(/\s+/g, ' '), 220)}`)
        .join('\n');
    table(
      ['No', 'Aplikasi', 'Analisa (Penyebab)', 'Tindakan Perbaikan'],
      d.rows.map((r, i) => {
        const rows = curApp.filter((x) => normKey(x.Aplikasi) === normKey(r.label));
        return [
          String(i + 1),
          r.label,
          ringkas(rows, 'Penyebab') || 'Penyebab belum diisi pada tiket.',
          ringkas(rows, 'Perbaikan') || 'Perbaikan belum diisi pada tiket.',
        ];
      }),
      { widths: [0.5, 2, 4, 4], align: ['center', 'left', 'left', 'left'], fontSize: 17 },
    );
  } else tableKosong(['No', 'Aplikasi', 'Analisa', 'Tindakan Perbaikan'], [], { widths: [0.5, 2, 4, 4] });
}
