h1('Data Dukung');
// Tabel SLA program vs realisasi per bulan
const tabelBulanProgram = (program, real = null) =>
  table(
    ['No', 'Bulan', 'SLA Program', 'SLA Realisasi'],
    Array.from({ length: 12 - PM + 1 }, (_, i) => [
      String(i + 1),
      BULAN[PM - 1 + i],
      fmtPct(program),
      i === 0 && real !== null ? fmtPct(real) : '',
    ]),
    { widths: [0.6, 2, 2, 2], ada: real !== null },
  );
