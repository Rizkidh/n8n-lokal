h2('Statistik Tiket');
h3('Jumlah Tiket Service Request dan Incident');
if (S.jmlSR + S.jmlINC > 0)
  image(
    chartPie(
      'TIKET',
      [
        { label: 'Service Request', value: S.jmlSR, color: '#002060' },
        { label: 'Incident', value: S.jmlINC, color: '#ED7D31' },
      ],
      { donut: true, w: 320 },
    ),
    300,
  );
else placeholderChart('TIKET');
table(
  ['Jenis', 'Jumlah'],
  [
    ['Service Request', `${fmtNum(S.jmlSR)} Tiket`],
    ['Incident', `${fmtNum(S.jmlINC)} Tiket`],
  ],
  { widths: [2, 2] },
);
h3('Prioritas Tiket');
{
  const map = [
    ['P1 / Critical', /critical/i],
    ['P2 / High', /high/i],
    ['P3 / Medium', /medium/i],
    ['P4 / Low', /low/i],
  ];
  const rows = map.map(([l, re]) => [
    l,
    woM.filter((r) => re.test(str(r.Priority))).length,
    incM.filter((r) => re.test(str(r.Priority))).length,
  ]);
  const lainSR = woM.length - rows.reduce((s, r) => s + r[1], 0);
  const lainINC = incM.length - rows.reduce((s, r) => s + r[2], 0);
  if (lainSR || lainINC) rows.push(['Tanpa Prioritas', lainSR, lainINC]);
  rows.push(['JUMLAH', woM.length, incM.length]);
  table(
    ['Prioritas', 'Service Request', 'Incident'],
    rows.map((r) => [r[0], r[1] ? fmtNum(r[1]) : '-', r[2] ? fmtNum(r[2]) : '-']),
    { boldLast: true, widths: [2, 2, 2] },
  );
}
h3('Status Tiket');
{
  const map = [
    ['Assigned', /assigned/i],
    ['In Progress', /in progress/i],
    ['Pending', /pending/i],
    ['Resolved/Completed', /resolved|completed/i],
    ['Closed', /closed/i],
  ];
  const rows = map.map(([l, re]) => [
    l,
    woM.filter((r) => re.test(str(r.Status))).length,
    incM.filter((r) => re.test(str(r.Status))).length,
  ]);
  rows.push(['JUMLAH', woM.length, incM.length]);
  table(
    ['Status', 'Service Request', 'Incident'],
    rows.map((r) => [r[0], r[1] ? fmtNum(r[1]) : '-', r[2] ? fmtNum(r[2]) : '-']),
    { boldLast: true, widths: [2, 2, 2] },
  );
}
