h2('Survey Kepuasan Layanan');
h3('Hasil Survey');
table(['Rata-Rata Nilai', 'Jumlah Respons', 'Respons Nilai 5'], [['', '', '']], { widths: [2, 2, 2] });
placeholderChart('Distribusi Nilai');
tableKosong(
  ['Nilai', 'Jumlah Respons'],
  ['5 - Sangat Memuaskan', '4 - Memuaskan', '3 - Cukup', '2 - Tidak Memuaskan', '1 - Sangat Tidak Memuaskan'],
  { widths: [4, 2] },
);
h3('Survey Service Request');
table(['Rata-Rata Nilai', 'Jumlah Respons', 'Jumlah Kategori'], [['', '', '']], { widths: [2, 2, 2] });
tableKosong(['Kategori', 'Jumlah Respons', 'Rata-Rata Nilai'], [], { widths: [4, 1.5, 1.5] });
h3('Survey Incident');
table(['Rata-Rata Nilai', 'Jumlah Respons', 'Jumlah Kategori'], [['', '', '']], { widths: [2, 2, 2] });
tableKosong(['Kategori', 'Jumlah Respons', 'Rata-Rata Nilai'], [], { widths: [4, 1.5, 1.5] });
