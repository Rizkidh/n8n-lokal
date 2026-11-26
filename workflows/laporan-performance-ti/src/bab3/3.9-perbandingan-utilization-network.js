h2(`Perbandingan Utilization Network Periode ${bulanLalu} - ${bulanIni} ${PY}`);
placeholderChart('Inbound');
placeholderChart('Outbound');
tableKosong(
  ['Link', `Inbound ${bulanLalu}`, `Inbound ${bulanIni}`, `Outbound ${bulanLalu}`, `Outbound ${bulanIni}`],
  [
    'Metronet DC (KP) - DCC (DCI) link 1 Lintasarta',
    'Metronet DC (KP) - DCC (DCI) link 2 Iforte',
    'Metronet DC (KP) - DCD (BDx) link 1 Lintasarta',
    'Metronet DC (KP) - DCD (BDx) link 2 Iforte',
    'Metronet DC (KP) - Telkomsel Main Lintasarta',
    'Metronet DC (KP) - Telkomsel Backup Iforte',
    'Metronet DCC (DCI) - DCD (BDx) link 1 Lintasarta',
    'Metronet DCC (DCI) - DCD (BDx) link 2 Iforte',
    'IP Transit DC (KP) Lintasarta',
    'IP Transit DCC (DCI) CBN',
    'Internet Dedicated DC (KP) Fiberstar',
    'Internet Dedicated DCC (DCI) Lintasarta',
    'Internet Dedicated DCD (BDx) Lintasarta',
    'Internet Dedicated DCD (BDx) Iforte',
  ],
  { widths: [4, 1.2, 1.2, 1.2, 1.2], fontSize: 17 },
);
keterangan('Kesimpulan:');
kosong();
