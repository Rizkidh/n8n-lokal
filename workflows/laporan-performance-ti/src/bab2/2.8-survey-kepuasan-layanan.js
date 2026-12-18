h2('Survey Kepuasan Layanan');
// Sumber: Survey_Request.xlsx
const LABEL_NILAI = {
  5: '5 - Sangat Memuaskan',
  4: '4 - Memuaskan',
  3: '3 - Cukup',
  2: '2 - Tidak Memuaskan',
  1: '1 - Sangat Tidak Memuaskan',
};
const WARNA_NILAI = { 5: '#002060', 4: '#4472C4', 3: '#A5A5A5', 2: '#FFC000', 1: '#ED7D31' };

// Tabel ringkasan: jumlah respons, jumlah memuaskan, % memuaskan
function ringkasanSurvey(s) {
  table(
    ['Jumlah Respons', 'Jumlah Memuaskan (Nilai 4 + 5)', '% Memuaskan'],
    [[fmtNum(s.total), fmtNum(s.memuaskan), fmtPct(s.pct)]],
    { widths: [2, 2.5, 2] },
  );
}

// 2.8.1 Hasil Survey
function renderHasilSurvey281() {
  h3('Hasil Survey');
  const s = surveyOf(SURVEY);
  if (!s.total) {
    table(['Jumlah Respons', 'Jumlah Memuaskan (Nilai 4 + 5)', '% Memuaskan'], [['', '', '']], {
      widths: [2, 2.5, 2],
    });
    placeholderChart('Distribusi Nilai');
    tableKosong(['Nilai', 'Jumlah Respons'], Object.values(LABEL_NILAI), { widths: [4, 2] });
    return;
  }
  ringkasanSurvey(s);
  const nilaiAda = [5, 4, 3, 2, 1].filter((n) => s.perNilai[n]);
  image(
    chartPie(
      'DISTRIBUSI NILAI SURVEY',
      nilaiAda.map((n) => ({ label: LABEL_NILAI[n], value: s.perNilai[n], color: WARNA_NILAI[n] })),
      { donut: true, w: 320 },
    ),
    300,
  );
  table(
    ['Nilai', 'Jumlah Respons'],
    [5, 4, 3, 2, 1].map((n) => [LABEL_NILAI[n], fmtNum(s.perNilai[n])]).concat([['Total', fmtNum(s.total)]]),
    { widths: [4, 2] },
  );
  para(
    `Pada bulan ${periode} terdapat **${fmtNum(s.total)} respons survey**, dengan **${fmtNum(s.memuaskan)} respons memuaskan** (nilai 4 dan 5) atau **${fmtPct(s.pct)}**.`,
  );
  sumberData(
    `Survey_Request (sheet "Survey Request"), bulan laporan; pivot baris Survey Value, nilai Count of Request ID; % Memuaskan = (Nilai 4 + 5) / Jumlah Total.`,
  );
}

// 2.8.2 / 2.8.3 Survey per kategori untuk satu Type
function renderSurveyPerKategori(judul, rows, type) {
  h3(judul);
  const s = surveyOf(rows);
  const kepala = ['Kategori', 'Nilai 1', 'Nilai 2', 'Nilai 3', 'Nilai 4', 'Nilai 5', 'Total', '% Memuaskan'];
  const lebar = { widths: [3.2, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 1.3] };
  if (!s.total) {
    table(['Jumlah Respons', 'Jumlah Memuaskan (Nilai 4 + 5)', '% Memuaskan'], [['', '', '']], {
      widths: [2, 2.5, 2],
    });
    tableKosong(kepala, [], lebar);
    return;
  }
  ringkasanSurvey(s);
  const baris = (label, x) => [
    label,
    ...[1, 2, 3, 4, 5].map((n) => (x.perNilai[n] ? fmtNum(x.perNilai[n]) : '-')),
    fmtNum(x.total),
    fmtPct(x.pct),
  ];
  table(
    kepala,
    surveyPerKategori(rows)
      .map((k) => baris(k.kategori, k))
      .concat([baris('Total', s)]),
    lebar,
  );
  para(
    `Survey ${type} bulan ${periode}: **${fmtNum(s.total)} respons**, **${fmtNum(s.memuaskan)} memuaskan** (nilai 4 dan 5) atau **${fmtPct(s.pct)}**.`,
  );
  sumberData(
    `Survey_Request, filter Type = ${type}; pivot baris Category 1, kolom Survey Value, nilai Count of Request ID; % Memuaskan per kategori = (Nilai 4 + 5) / Jumlah Total per kategori.`,
  );
}

renderHasilSurvey281();
renderSurveyPerKategori('Survey Service Request', surveyWo, 'Work Order');
renderSurveyPerKategori('Survey Incident', surveyInc, 'Incident');
