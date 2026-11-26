h2('Aset TI');
h3('Jumlah Aset Per Kategori');
placeholderChart('Jumlah Aset per Kategori');
tableKosong(['Kategori', 'Jumlah'], [], { widths: [4, 2] });
h3('Jumlah Aset TI Berdasarkan Umur Aset TI');
placeholderChart('Jumlah Aset TI Berdasarkan Umur');
tableKosong(['Jenis', '1-2 Tahun', '3-4 Tahun', '≥ 5 Tahun'], ['PC Desktop', 'PC All In One', 'PC Mini', 'Notebook'], {
  widths: [3, 1.5, 1.5, 1.5],
});
h3('Tren Penambahan Aset TI per Bulan');
placeholderChart('Tren Penambahan Aset TI');
tableKosong(['Bulan', 'PC Desktop', 'PC All In One', 'PC Mini', 'Notebook'], bulanTren.map(MONTH_PERIODS), {
  widths: [2, 1.5, 1.5, 1.5, 1.5],
});
