h2('Problem Management');
// Sumber: Problem_Management.xlsx
h3('Jumlah Tiket Problem');
if (PROB.length) {
  const selesai = PROB.filter(probSelesai).length;
  const open = PROB.length - selesai;
  image(
    chartPie(
      'TIKET PROBLEM',
      [
        { label: 'Completed', value: selesai, color: '#002060' },
        { label: 'Open', value: open, color: '#ED7D31' },
      ],
      { donut: true, w: 320 },
    ),
    300,
  );
  table(
    ['Status', 'Jumlah'],
    [
      ['Completed', `${fmtNum(selesai)} Tiket`],
      ['Open', `${fmtNum(open)} Tiket`],
    ],
    { widths: [2, 2] },
  );
} else {
  placeholderChart('TIKET PROBLEM');
  table(
    ['Status', 'Jumlah'],
    [
      ['Completed', ''],
      ['Open', ''],
    ],
    { widths: [2, 2] },
  );
}
h3('Area Problem');
if (PROB.length && KOLOM_PROB.area)
  table(
    ['Area Problem', 'Jumlah Tiket'],
    countBy(PROB_PBI, (r) => r[KOLOM_PROB.area]).map((x) => [x.label, fmtNum(x.count)]),
    { widths: [4, 1.5] },
  );
else tableKosong(['Area Problem', 'Jumlah Tiket'], [], { widths: [4, 1.5] });
h3('Kategori RCA');
if (PROB.length && KOLOM_PROB.rca)
  table(
    ['Kategori RCA', 'Jumlah Tiket'],
    countBy(PROB_PBI, (r) => r[KOLOM_PROB.rca]).map((x) => [x.label, fmtNum(x.count)]),
    { widths: [4, 1.5] },
  );
else tableKosong(['Kategori RCA', 'Jumlah Tiket'], [], { widths: [4, 1.5] });
