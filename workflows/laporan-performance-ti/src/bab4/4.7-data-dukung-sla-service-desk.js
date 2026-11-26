h2('Data Dukung SLA Service Desk');
table(
  ['No', 'Bulan', 'SLA Program', 'SLA Service Desk Incident', 'SLA Service Desk SRM'],
  Array.from({ length: 12 - PM + 1 }, (_, i) => [String(i + 1), BULAN[PM - 1 + i], i === 0 ? '98,50%' : '', '', '']),
  { widths: [0.6, 2, 1.6, 2, 2], ada: false },
);
