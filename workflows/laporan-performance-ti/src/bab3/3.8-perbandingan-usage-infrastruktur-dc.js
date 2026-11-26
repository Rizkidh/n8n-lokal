h2(`Perbandingan Usage Infrastruktur DC (DCA/DCC/DCD) Periode ${bulanLalu} - ${bulanIni} ${PY}`);
h3(`Aset Data Center Periode ${bulanLalu} - ${bulanIni} ${PY}`);
placeholderChart('Infrastruktur DC (DCA/DCC/DCD)');
tableKosong(
  ['Jenis', bulanLalu, bulanIni],
  [
    'HCI Server',
    'Non HCI Server',
    'Server Baremetal',
    'Virtual Machine',
    'NAS Storage',
    'SAN Storage',
    'Backup Appliance',
    'Object-Storage',
  ],
  { widths: [3, 1.5, 1.5] },
);
for (const [judul, sistem] of [
  [`SAP HANA Dev & QA DC (DCA/DCC/DCD) Periode ${bulanLalu} - ${bulanIni} ${PY}`, ['SAP HANA Dev & QA']],
  ['SAP Hana Prod Utilization', ['SAP HANA Production', 'SAP HANA Prod Slave']],
]) {
  h3(judul);
  sistem.forEach((s) => {
    placeholderChart(s);
    tableKosong(['Metrik', bulanLalu, bulanIni], ['CPU Usage', 'Memory Usage', 'Storage Usage'], {
      widths: [3, 1.5, 1.5],
    });
  });
  keterangan('Kesimpulan:');
  kosong();
}
h3(`Storage Utilization DC (DCA/DCC/DCD) Periode ${bulanLalu} - ${bulanIni} ${PY}`);
placeholderChart('Storage Utilization');
tableKosong(
  ['Storage', bulanLalu, bulanIni],
  [
    'Object Storage',
    ...Array.from({ length: 10 }, (_, i) => `KAI-Luns-${String(i + 1).padStart(2, '0')}`),
    ...Array.from({ length: 7 }, (_, i) => `HDS_Datastore_${i + 1}`),
    'STR-039',
    'STR-042',
    'NAS - Dokumen',
    'NAS - Pajak',
  ],
  { widths: [3, 1.5, 1.5] },
);
h3(`Cluster Production dan Cluster Vxrail Server DCA Periode ${bulanLalu} - ${bulanIni} ${PY}`);
['Cluster Production', 'Cluster Vxrail'].forEach((s) => {
  placeholderChart(s);
  tableKosong(['Metrik', bulanLalu, bulanIni], ['CPU Usage', 'Memory Usage'], { widths: [3, 1.5, 1.5] });
});
h3(`Tableau Multinode Periode ${bulanLalu} - ${bulanIni} ${PY}`);
['Tableau Node 1', 'Tableau Node 2', 'Tableau Node 3'].forEach((s) => {
  placeholderChart(s);
  tableKosong(['Metrik', bulanLalu, bulanIni], ['CPU', 'Memory', 'Storage'], { widths: [3, 1.5, 1.5] });
});
