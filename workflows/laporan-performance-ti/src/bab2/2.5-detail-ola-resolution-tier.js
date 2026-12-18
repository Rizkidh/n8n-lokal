h2('Detail OLA Resolution Tier');
// Tabel %OLA per unit (kolom WO dan Incident)
function tabelOla(judulKolom, wo, inc, labelCadangan) {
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
{
  const opsi = { tier: OLA_FILE.tier23, grupKecuali: OLA_FILE.bukanItOperation };
  tabelOla(
    'Divisi / Unit',
    olaFilePerUnit(olaWoFile, { ...opsi, goal: OLA_FILE.goalResolution.wo }),
    olaFilePerUnit(olaIncFile, { ...opsi, goal: OLA_FILE.goalResolution.inc }),
    [
      'IT Application',
      'IT Asset',
      'IT Data Center',
      'IT Database',
      'IT End User Support',
      'IT Network',
      'IT Security',
      'IT SOC',
    ],
  );
  sumberData(
    'Filter 2.5.1: file OLA_Work_Order / OLA_Incident; bulan laporan + Group Tier = Tier 2 dan Tier 3 + GoalCategoryChar = Work Order Resolution / Incident Resolution Time + OLA Group = unit IT Operation (selain Daop, Divre, Balai Yasa, LRT, Service Desk, IT Development); dedup per Duplicate Check (ada Met dan Missed: Missed dihapus; semua Met: disisakan satu); pivot baris OLA Group, kolom MeasurementStatus; %OLA = Met/(Met+Missed) per unit.',
  );
}
h3('OLA Resolution Tier 2 - Daerah');
{
  const opsi = { tier: OLA_FILE.tier2, grupHanya: OLA_FILE.daerah };
  tabelOla(
    'Daerah',
    olaFilePerUnit(olaWoFile, { ...opsi, goal: OLA_FILE.goalResolution.wo }),
    olaFilePerUnit(olaIncFile, { ...opsi, goal: OLA_FILE.goalResolution.inc }),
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
  sumberData(
    'Filter 2.5.2: file OLA_Work_Order / OLA_Incident; bulan laporan + Group Tier = Tier 2 + GoalCategoryChar = Work Order Resolution / Incident Resolution Time + OLA Group = Daop / Divre / Balai Yasa / LRT; dedup per Duplicate Check (ada Met dan Missed: Missed dihapus; semua Met: disisakan satu); pivot baris OLA Group, kolom MeasurementStatus; %OLA = Met/(Met+Missed) per unit.',
  );
}
