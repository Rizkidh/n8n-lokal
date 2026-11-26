h2('Data Dukung SLA End Point Security');
// Rumus 3.1.2.2: SLA = Total Aset Sentinel / Total Aset BMC × 100% (site Kantor Pusat)
if (slaEndPoint !== null) {
  const pros = (MANUAL.asetSentinel / MANUAL.asetBmc) * 100;
  table(
    ['Nama Daerah', 'Data Aset di BMC', 'Data Terinstal Sentinel', 'Prosentase', 'SLA'],
    [
      ['Kantor Pusat', fmtNum(MANUAL.asetBmc), fmtNum(MANUAL.asetSentinel), fmtPct(pros), fmtPct(slaEndPoint, 0)],
      ['Grand Total', fmtNum(MANUAL.asetBmc), fmtNum(MANUAL.asetSentinel), fmtPct(pros), fmtPct(slaEndPoint, 0)],
    ],
    { widths: [2, 1.5, 1.5, 1.2, 1], boldLast: true },
  );
} else
  tableKosong(['Nama Daerah', 'Data Aset di BMC', 'Data Terinstal Sentinel', 'Prosentase', 'SLA'], ['Kantor Pusat'], {
    widths: [2, 1.5, 1.5, 1.2, 1],
  });
para(
  'SLA End Point berdasarkan jumlah perangkat yang sudah terinstal Sentinel dan dimonitor melalui dashboard Sentinel, dibandingkan dengan data aset di BMC (site Kantor Pusat).',
);
