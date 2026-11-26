h2('Data Dukung SLA Infrastruktur DCA');
h3('SLA DCA');
tabelBulanProgram(99);
tableKosong(
  ['Server Aktif', 'DCA', 'DCB', 'DCC', 'DCD', 'TOTAL'],
  [
    'HCI Server',
    'Non HCI Server',
    'Server Baremetal',
    'Virtual Machine',
    'NAS Storage',
    'SAN Storage',
    'Backup Appliance',
    'Object-Storage',
    'Total',
  ],
  { widths: [2.5, 1, 1, 1, 1, 1] },
);
h3('Data Incident DCA');
{
  const rows = incM.filter((r) => /server|storage/i.test(str(r['OpCat 1'])));
  if (rows.length)
    table(
      ['No', 'Waktu Kejadian', 'Waktu Selesai', 'No Tiket', 'Gangguan', 'Penyebab dan Perbaikan', 'Severity', 'Status'],
      rows.map((r, i) => [
        String(i + 1),
        fmtTgl(r['Submit Date']),
        fmtTgl(r['Resolved Date']),
        r._id,
        potong(str(r.Summary) || str(r['OpCat 3']), 80),
        potong([str(r.Penyebab), str(r.Perbaikan)].filter(Boolean).join(' / '), 160),
        str(r.Priority),
        str(r.Status),
      ]),
      { widths: [0.5, 1.4, 1.4, 1.6, 2.2, 3, 0.9, 0.9], fontSize: 15 },
    );
  else
    table(
      ['No', 'Waktu Kejadian', 'Waktu Selesai', 'No Tiket', 'Gangguan', 'Penyebab dan Perbaikan', 'Severity', 'Status'],
      [['NIHIL', '', '', '', '', '', '', '']],
      { widths: [0.5, 1.4, 1.4, 1.6, 2.2, 3, 0.9, 0.9], ada: incM.length > 0 },
    );
}
for (const t of [
  'Cluster Production Server DCA Resource Utilization',
  'Storage DCA Resource Utilization',
  'Cluster Vxrail Server DCA Resource Utilization',
  'Cluster Subsidiaries New Server DCA Resource Utilization',
  'Cluster Dev New Server DCA Resource Utilization',
  'ExaCC DC Resource Utilization',
  'ExaCC Storage (ASM) Resource Utilization',
  'Sap Hana (DEV&QA) DCA Resource Utilization',
  'Sap Hana Prod Utilization',
  'Tableau Multinode DCA Resource Utilization',
  'Backup Capacity',
  'Utilisasi Server HCI DCC',
  'Utilisasi Server HCI DCD',
  'AWS Instance',
]) {
  h3(t);
  kosong();
}
