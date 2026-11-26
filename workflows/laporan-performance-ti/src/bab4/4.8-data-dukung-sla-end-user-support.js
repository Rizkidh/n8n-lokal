h2('Data Dukung SLA End User Support');
table(
  ['No', 'Bulan', 'SLA Program', 'SLA EUS Incident', 'SLA EUS SRM'],
  Array.from({ length: 12 - PM + 1 }, (_, i) => [String(i + 1), BULAN[PM - 1 + i], i === 0 ? '98,50%' : '', '', '']),
  { widths: [0.6, 2, 1.6, 2, 2], ada: false },
);
