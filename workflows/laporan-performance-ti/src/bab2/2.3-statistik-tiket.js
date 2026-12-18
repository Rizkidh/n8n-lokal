h2('Statistik Tiket');

const STAT_231 = {
  srRows: slaWoM,
  incRows: slaIncM,
  jmlSR: slaWoM.length,
  jmlINC: slaIncM.length,
};

// 2.3.1 Jumlah Tiket Service Request dan Incident
function renderJumlahTiket231() {
  h3('Jumlah Tiket Service Request dan Incident');
  const { jmlSR, jmlINC } = STAT_231;
  if (jmlSR + jmlINC > 0)
    image(
      chartPie(
        'TIKET',
        [
          { label: 'Service Request', value: jmlSR, color: '#002060' },
          { label: 'Incident', value: jmlINC, color: '#ED7D31' },
        ],
        { donut: true, w: 320 },
      ),
      300,
    );
  else placeholderChart('TIKET');
  table(
    ['Jenis', 'Jumlah'],
    [
      ['Service Request', `${fmtNum(jmlSR)} Tiket`],
      ['Incident', `${fmtNum(jmlINC)} Tiket`],
    ],
    { widths: [2, 2] },
  );
  sumberData(
    'Filter 2.3.1: bulan laporan + dedup Incident ID/Work Order ID dari MeasurementStatus (pakai Met terakhir; jika tidak ada Met, pakai Missed terakhir). Tiket Detached/tanpa status tetap dihitung.',
  );
}

// 2.3.2 Prioritas Tiket
function rowsPrioritas232() {
  const { srRows, incRows } = STAT_231;
  const map = [
    ['P1 / Critical', /critical/i],
    ['P2 / High', /high/i],
    ['P3 / Medium', /medium/i],
    ['P4 / Low', /low/i],
  ];
  const rows = map.map(([l, re]) => [
    l,
    srRows.filter((r) => re.test(str(r.Priority))).length,
    incRows.filter((r) => re.test(str(r.Priority))).length,
  ]);
  const lainSR = srRows.length - rows.reduce((s, r) => s + r[1], 0);
  const lainINC = incRows.length - rows.reduce((s, r) => s + r[2], 0);
  if (lainSR || lainINC) rows.push(['Tanpa Prioritas', lainSR, lainINC]);
  rows.push(['JUMLAH', srRows.length, incRows.length]);
  return rows;
}

// Render 2.3.2
function renderPrioritas232() {
  h3('Prioritas Tiket');
  const rows = rowsPrioritas232();
  table(
    ['Prioritas', 'Service Request', 'Incident'],
    rows.map((r) => [r[0], r[1] ? fmtNum(r[1]) : '-', r[2] ? fmtNum(r[2]) : '-']),
    { boldLast: true, widths: [2, 2, 2] },
  );
}

// 2.3.3 Status Tiket
function rowsStatus233() {
  const { srRows, incRows } = STAT_231;
  const map = [
    ['Assigned', /assigned/i],
    ['In Progress', /in progress/i],
    ['Pending', /pending/i],
    ['Resolved/Completed', /resolved|completed/i],
    ['Closed', /closed/i],
  ];
  const rows = map.map(([l, re]) => [
    l,
    srRows.filter((r) => re.test(str(r.Status))).length,
    incRows.filter((r) => re.test(str(r.Status))).length,
  ]);
  rows.push(['JUMLAH', srRows.length, incRows.length]);
  return rows;
}

// Render 2.3.3
function renderStatus233() {
  h3('Status Tiket');
  const rows = rowsStatus233();
  table(
    ['Status', 'Service Request', 'Incident'],
    rows.map((r) => [r[0], r[1] ? fmtNum(r[1]) : '-', r[2] ? fmtNum(r[2]) : '-']),
    { boldLast: true, widths: [2, 2, 2] },
  );
}

renderJumlahTiket231();
renderPrioritas232();
renderStatus233();
