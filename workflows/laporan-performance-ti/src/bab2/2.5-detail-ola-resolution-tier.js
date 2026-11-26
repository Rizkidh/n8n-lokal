h2('Detail OLA Resolution Tier');
sumberData(`SR — ${sumberSla.wo}; Incident — ${sumberSla.inc}.`);
// Rumus 2.5: Met/Missed per divisi/unit kerja (grup tiket), WO dan Incident
function tabelOlaUnit(judulKolom, tiers, labelCadangan) {
  const wo = olaPerUnit(slaWoM, tiers);
  const inc = olaPerUnit(slaIncM, tiers);
  const units = [...new Set([...wo.map((x) => x.unit), ...inc.map((x) => x.unit)])].sort((a, b) => a.localeCompare(b));
  if (!units.length)
    return tableKosong([judulKolom, '% OLA WO', '% OLA INC'], labelCadangan, { widths: [4, 1.5, 1.5] });
  const nilai = (arr, u) => {
    const x = arr.find((y) => y.unit === u);
    return x && x.sla ? fmtDec(x.sla.pct) : '-';
  };
  table(
    [judulKolom, '% OLA WO', '% OLA INC'],
    units.map((u) => [u, nilai(wo, u), nilai(inc, u)]),
    { widths: [4, 1.5, 1.5] },
  );
}
h3('OLA Resolution Tier 2 dan 3 – Kantor Pusat');
tabelOlaUnit(
  'Divisi / Unit',
  ['kp', 'tier3'],
  [
    'IT Application',
    'IT Application – SAP',
    'IT Data Center',
    'IT Database',
    'IT End User Support',
    'IT Network And Security Operation',
    'IT Security',
    'IT Service Operation',
    'IT Ticketing',
  ],
);
h3('OLA Resolution Tier 2 - Daerah');
tabelOlaUnit(
  'Daerah',
  ['daerah'],
  [
    'IT Daop 1 Jakarta',
    'IT Daop 2 Bandung',
    'IT Daop 3 Cirebon',
    'IT Daop 4 Semarang',
    'IT Daop 5 Purwokerto',
    'IT Daop 6 Yogyakarta',
    'IT Daop 7 Madiun',
    'IT Daop 8 Surabaya',
    'IT Daop 9 Jember',
    'IT Divre I Sumatera Utara',
    'IT Divre II Sumatera Barat',
    'IT Divre III Palembang',
    'IT Divre IV Tanjung Karang',
    'IT Sub Divre I.1 Aceh',
    'IT Balai Yasa Lahat',
    'IT Balai Yasa Manggarai',
    'IT Balai Yasa Pulubrayan',
    'IT Balai Yasa Surabaya Gubeng',
    'IT Balai Yasa Tegal',
    'IT Balai Yasa Yogyakarta',
    'IT LRT Jabodebek',
  ],
);
